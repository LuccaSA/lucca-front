import { HttpClient } from '@angular/common/http';
import { Directive, OnInit, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { luNullableNumberAttribute } from '@lucca-front/ng/core';
import { TreeGenerator, TreeNode, applySearchDelimiter, luAccumulatePages } from '@lucca-front/ng/core-select';
import { ALuCoreSelectApiDirective } from '@lucca-front/ng/core-select/api';
import { BehaviorSubject, Observable, finalize, forkJoin, map, of, takeUntil, tap } from 'rxjs';
import { LuLegalEntityEstablishmentDisplayerComponent } from './legal-entity-establishment-displayer.component';
import { LuLegalEntityEstablishmentOptionComponent } from './legal-entity-establishment-option.component';
import {
	LuEstablishmentOption,
	LuLegalEntityEstablishmentOption,
	LuLegalEntityEstablishmentSelection,
	LuLegalEntityOption,
	luIsEstablishmentOption,
	luIsLegalEntityOption,
	luLegalEntityEstablishmentOptions,
	luLegalEntityEstablishmentSelection,
} from './models';

/** Pinned by the API, which rejects a request without it. */
const API_VERSION = '2024-11-01';

/** Every collection of the API answers in this shape. */
interface ApiCollection<T> {
	items?: T[];
	links?: { prev?: { cursor: string } | null; next?: { cursor: string } | null } | null;
	embedded?: Record<string, Record<string, unknown>> | null;
}

/** One page, flattened: what it holds, and the cursor that reaches the next one. */
interface Page<T> {
	items: T[];
	nextCursor: string | null;
}

/**
 * Lists legal entities and their establishments in a single multi-select, so a setting can target
 * either level. There is no endpoint serving both, so the two collections are combined here: the
 * legal entities drive the list, and a legal entity fetches its establishments when it is unfolded.
 *
 * Options are the API's own legal entities and establishments, kept whole: nothing is mapped or
 * added, so the published value hands back every field the API sent.
 *
 * The field shows up to 20 values before grouping the rest behind a "+ N" chip, which the
 * consumer sets with `[maxValuesShown]="20"`: a directive cannot give an Angular input a
 * different default, the shell keeps its own.
 */
@Directive({
	// The attribute is already prefixed with "lu-multi-select"
	// eslint-disable-next-line @angular-eslint/directive-selector
	selector: 'lu-multi-select[legalEntitiesEstablishments]',
	exportAs: 'luLegalEntitiesEstablishments',
	host: {
		// Legal entity and establishment names run long, so a chip gets more room here than elsewhere
		'[style.--components-multiSelect-displayerChip-maxInlineSize]': "'12rem'",
	},
})
export class LuCoreSelectLegalEntitiesEstablishmentsDirective
	extends ALuCoreSelectApiDirective<LuLegalEntityEstablishmentOption>
	implements OnInit, TreeGenerator<LuLegalEntityEstablishmentOption, TreeNode<LuLegalEntityEstablishmentOption>>
{
	protected httpClient = inject(HttpClient);

	/**
	 * Bigger pages than the select's default: a search walks two collections at once and a legal
	 * entity its establishments to the end, so fewer, fuller pages cost less than the round-trips.
	 */
	protected override pageSize = 50;

	readonly legalEntitiesUrl = input<string>('/lucca-api/legal-entities');
	readonly establishmentsUrl = input<string>('/lucca-api/business-establishments');
	readonly searchDelimiter = input<string>(' ');

	/** Extra query params, sent to both collections. */
	readonly filters = input<Record<string, string | number | boolean> | null>(null);

	/** Restricts both levels to the ones the user can act on through any of these operations, sent as `operations`. */
	readonly operationIds = input<readonly number[] | null>(null);

	/** Restricts both levels to the ones the user can act on through each of these operations, sent as `uniqueOperations`. */
	readonly uniqueOperationIds = input<readonly number[] | null>(null);

	/** The application instance the operations belong to, sent as `appInstanceId`. */
	readonly appInstanceId = input(null, { transform: luNullableNumberAttribute });

	/**
	 * What restricts the selectable rows, sent with every request: the list, the search on both
	 * levels and the establishments of an unfolded legal entity.
	 */
	readonly #restrictionParams = computed<Record<string, string | number | boolean>>(() => {
		const operationIds = this.operationIds();
		const uniqueOperationIds = this.uniqueOperationIds();
		const appInstanceId = this.appInstanceId();
		return {
			...this.filters(),
			...(operationIds ? { operations: operationIds.join(',') } : {}),
			...(uniqueOperationIds ? { uniqueOperations: uniqueOperationIds.join(',') } : {}),
			...(appInstanceId ? { appInstanceId } : {}),
		};
	});

	/** The restrictions the establishments in `#allChildren` were fetched with. */
	#allChildrenRestrictions = '';

	/**
	 * Establishments are folded under their legal entity. Read by the panel through the tree generator
	 * contract: without it the list would have to load every establishment of every legal entity up
	 * front, which is what this field exists to avoid.
	 */
	readonly collapsable = true;

	/**
	 * A legal entity is a rule: selecting it covers the establishments it holds today and those added
	 * later, so it is published alone. Selecting its establishments one by one would freeze the
	 * selection to the ones that exist now, which is the opposite of what the field is for.
	 */
	readonly parentStandsForChildren = true;

	/**
	 * What the panel renders under each legal entity. A `BehaviorSubject` rather than a plain map
	 * because `transformOptions` keeps listening to it: every change re-emits the whole option list
	 * with the children spliced in, which is how rows fetched after the fact reach a pipeline that
	 * otherwise only grows one page at a time.
	 */
	readonly #renderedChildren$ = new BehaviorSubject<ReadonlyMap<string, LuEstablishmentOption[]>>(new Map());

	/** Everything a legal entity holds, kept across searches so clearing one costs no refetch. */
	readonly #allChildren = new Map<string, LuEstablishmentOption[]>();

	/** What the current clue matched, per legal entity. A search shows these alone. */
	readonly #matchedChildren = new Map<string, LuEstablishmentOption[]>();

	/** Legal entities whose establishments are on their way: unfolding one again must not ask twice. */
	readonly #loadingLegalEntityIds = new Set<string>();

	/**
	 * Legal entities the current clue matched by their own name. They are in the list for themselves,
	 * not for a subset of what they hold, so they show every establishment they have rather than
	 * the matched ones — of which they may have none.
	 */
	readonly #nameMatchedLegalEntityIds = new Set<string>();

	/**
	 * Which legal entities are unfolded. Held here rather than in the branches, which die with the
	 * panel: this is what makes an unfolded row still unfolded the next time the panel opens, and
	 * what lets a row folded by hand during a search stay folded until the clue changes.
	 */
	readonly #expandedLegalEntityIds = new Set<string>();

	/** The unfolded rows as they were before the current search, restored when it is cleared. */
	#expandedBeforeSearch: Set<string> | null = null;

	/**
	 * Cursor opening each page of a collection, learned from the page before it. Pages are asked for
	 * strictly in order and never two at a time, so remembering them by index is enough to walk a
	 * cursor-paginated collection through an accumulator that only counts. Kept per collection: a
	 * search walks both of them at once, and they run out at pages of their own.
	 */
	readonly #cursorsByPage = new Map<string, Map<number, string>>();

	protected readonly clue = toSignal(this.clue$);

	protected override readonly paramsSignal = computed<Record<string, string | number | boolean>>(() => {
		const clue = this.clue();
		// Neither collection takes a sort, so the order is the one the API returns.
		const params: Record<string, string | number | boolean> = { ...this.#restrictionParams() };
		if (clue) {
			params['search'] = applySearchDelimiter(clue, this.searchDelimiter());
		}
		return params;
	});

	protected override readonly params$: Observable<Record<string, string | number | boolean>> = toObservable(this.paramsSignal);

	// A legal entity and an establishment can share an id, so the level has to be part of the key:
	// everything downstream — `track`, the comparer, the selected check — keys options on it.
	protected override optionKey = (option: LuLegalEntityEstablishmentOption) => `${luIsEstablishmentOption(option) ? 'establishment' : 'legalEntity'}:${option.id}`;

	constructor() {
		super();
		this.select.treeGenerator = this;
		// The default renderer reads `name`, which the API calls `legalName` on a legal entity
		this.select.optionTpl.set(LuLegalEntityEstablishmentOptionComponent);
		// Only the chips read `valueTpl`, which adds the icon of a legal entity to the label
		this.select.valueTpl.set(LuLegalEntityEstablishmentDisplayerComponent);

		// The select keeps working on a flat array of options internally — which is what every
		// count, chip and placeholder of `lu-multi-select` reads — and only the two ends of the
		// form-control contract are translated. Same interception point as `withSelectAll`, minus
		// its eight other patches: the internal shape is unchanged here.
		const writeOptions = this.select.writeValue.bind(this.select);
		const registerOptionsChange = this.select.registerOnChange.bind(this.select);

		this.select.writeValue = (value) => writeOptions(luLegalEntityEstablishmentOptions(value as LuLegalEntityEstablishmentSelection | null));
		(this.select as { registerOnChange: (fn: (value: LuLegalEntityEstablishmentSelection) => void) => void }).registerOnChange = (onChange) =>
			registerOptionsChange((options) => onChange(luLegalEntityEstablishmentSelection((options as LuLegalEntityEstablishmentOption[]) ?? [])));
	}

	public override ngOnInit(): void {
		super.ngOnInit();
		this.select.optionExpandedChange$.pipe(takeUntil(this.destroy$)).subscribe(({ option, expanded }) => this.#onExpandedChange(option, expanded));
	}

	/**
	 * Called right before page 0 of a new clue or params, which is where a search begins and ends.
	 * Hooked here rather than on the clue stream, which has no ordering guarantee against the reload
	 * it triggers — the matches were being wiped just after being recorded.
	 */
	protected override clearLastPageByClue(): void {
		super.clearLastPageByClue();
		const clue = this.clue() ?? '';
		this.#matchedChildren.clear();
		this.#nameMatchedLegalEntityIds.clear();
		this.#cursorsByPage.clear();

		// Establishments are kept across searches, but not across restrictions: those fetched under the
		// previous ones may no longer be selectable, or be missing ones that now are
		const restrictions = JSON.stringify(this.#restrictionParams());
		if (restrictions !== this.#allChildrenRestrictions) {
			this.#allChildrenRestrictions = restrictions;
			this.#allChildren.clear();
		}

		if (clue && this.#expandedBeforeSearch === null) {
			// Entering a search: what the user had unfolded is put aside, to be given back after
			this.#expandedBeforeSearch = new Set(this.#expandedLegalEntityIds);
		} else if (!clue && this.#expandedBeforeSearch !== null) {
			this.#expandedLegalEntityIds.clear();
			this.#expandedBeforeSearch.forEach((id) => this.#expandedLegalEntityIds.add(id));
			this.#expandedBeforeSearch = null;
		}

		this.#publishChildren();
	}

	/**
	 * A search shows only the establishments it matched; outside one, everything a legal entity holds.
	 * A legal entity the clue matched by name is the exception: it is listed for itself, so it shows
	 * everything it holds too, as soon as unfolding it has loaded them.
	 */
	#publishChildren(): void {
		if (!this.clue()) {
			this.#renderedChildren$.next(new Map(this.#allChildren));
			return;
		}
		const rendered = new Map(this.#matchedChildren);
		for (const legalEntityId of this.#nameMatchedLegalEntityIds) {
			const allChildren = this.#allChildren.get(legalEntityId);
			if (allChildren) {
				rendered.set(legalEntityId, allChildren);
			}
		}
		this.#renderedChildren$.next(rendered);
	}

	/**
	 * The end of the collection is told by the API — a missing `next` link — rather than guessed from
	 * a short page, which is wrong whenever the total is an exact multiple of the page size.
	 */
	protected override getOptionsPage(params: Record<string, string | number | boolean> | null, page: number): Observable<{ items: LuLegalEntityEstablishmentOption[]; isLastPage: boolean }> {
		return this.#loadListPage(params, page).pipe(map(({ items, nextCursor }) => ({ items, isLastPage: nextCursor === null })));
	}

	protected override getOptions(params: Record<string, string | number | boolean> | null, page: number): Observable<LuLegalEntityEstablishmentOption[]> {
		return this.#loadListPage(params, page).pipe(map(({ items }) => items));
	}

	/**
	 * Without a clue the list is the legal entities. With one it is searched on both levels at once:
	 * the legal entities whose own name matches, and those holding an establishment that does.
	 */
	#loadListPage(params: Record<string, string | number | boolean> | null, page: number): Observable<Page<LuLegalEntityOption>> {
		return this.clue() ? this.#searchLegalEntities(params, page) : this.#fetchLegalEntities(params, page);
	}

	/**
	 * Neither collection can answer for the other, so each is walked on its own and their pages are
	 * merged. A legal entity reached both ways shows up once, and the page is the last one only when
	 * both collections have run out — the one still holding rows keeps the list going alone.
	 */
	#searchLegalEntities(params: Record<string, string | number | boolean> | null, page: number): Observable<Page<LuLegalEntityOption>> {
		return forkJoin([this.#searchLegalEntitiesByName(params, page), this.#searchLegalEntitiesByEstablishment(params, page)]).pipe(
			map(([byName, byEstablishment]) => {
				const byId = new Map<string, LuLegalEntityOption>();
				for (const legalEntity of [...byName.items, ...byEstablishment.items]) {
					if (!byId.has(legalEntity.id)) {
						byId.set(legalEntity.id, legalEntity);
					}
				}
				this.#publishChildren();
				return { items: [...byId.values()], nextCursor: byName.nextCursor ?? byEstablishment.nextCursor };
			}),
		);
	}

	/** The legal entities whose own name the clue matched, taken from their own collection. */
	#searchLegalEntitiesByName(params: Record<string, string | number | boolean> | null, page: number): Observable<Page<LuLegalEntityOption>> {
		return this.#fetchLegalEntities(params, page).pipe(tap(({ items }) => items.forEach((legalEntity) => this.#nameMatchedLegalEntityIds.add(legalEntity.id))));
	}

	#fetchLegalEntities(params: Record<string, string | number | boolean> | null, page: number): Observable<Page<LuLegalEntityOption>> {
		return this.#fetchCollection<LuLegalEntityOption>(this.legalEntitiesUrl(), params, page).pipe(
			map((body) => ({
				items: body.items ?? [],
				nextCursor: body.links?.next?.cursor ?? null,
			})),
		);
	}

	/**
	 * The legal entities holding an establishment the clue matched. An establishment carries only a
	 * reference to its legal entity, the full one arriving in `embedded` — that dictionary is the only
	 * join the two collections have. Matches are recorded on the way, so the rows are already in
	 * place when the branch unfolds.
	 */
	#searchLegalEntitiesByEstablishment(params: Record<string, string | number | boolean> | null, page: number): Observable<Page<LuLegalEntityOption>> {
		return this.#fetchCollection<LuEstablishmentOption>(this.establishmentsUrl(), { ...params, include: 'embedded,links' }, page).pipe(
			map((body) => {
				const legalEntities = (body.embedded?.['legal-entity'] ?? {}) as Record<string, LuLegalEntityOption | undefined>;
				const byId = new Map<string, LuLegalEntityOption>();

				for (const establishment of body.items ?? []) {
					const legalEntityId = establishment.legalEntity.id;
					const legalEntity = legalEntities[legalEntityId];
					if (legalEntity && !byId.has(legalEntityId)) {
						byId.set(legalEntityId, legalEntity);
					}
					this.#recordMatch(establishment);
				}

				return { items: [...byId.values()], nextCursor: body.links?.next?.cursor ?? null };
			}),
		);
	}

	#recordMatch(establishment: LuEstablishmentOption): void {
		const legalEntityId = establishment.legalEntity.id;
		const matched = this.#matchedChildren.get(legalEntityId);
		// Unfolded on its first match of this search, so the match is visible. A row folded by hand
		// afterwards leaves this set and stays folded: the later pages of the same clue must not put
		// it back, only the next clue does.
		if (!matched) {
			this.#expandedLegalEntityIds.add(legalEntityId);
		}
		this.#matchedChildren.set(legalEntityId, [...(matched ?? []), establishment]);
	}

	/**
	 * Splices the establishments of every unfolded legal entity right after it. Done here rather than in
	 * the branch because the accumulated option list is a single array indexed by page, and the
	 * hierarchy is only a view over it: children held in a branch would never reach it.
	 *
	 * Options are deduplicated on the way: a search lists the legal entities its matches belong to, so a
	 * legal entity whose establishments matched on two pages is accumulated twice — once a duplicate
	 * row with the same tracking key, once its children spliced in twice.
	 */
	protected override transformOptions(options: readonly LuLegalEntityEstablishmentOption[]): Observable<readonly LuLegalEntityEstablishmentOption[]> {
		return this.#renderedChildren$.pipe(
			map((children) => {
				const seen = new Set<unknown>();
				const result: LuLegalEntityEstablishmentOption[] = [];
				const push = (option: LuLegalEntityEstablishmentOption): boolean => {
					const key = this.optionKey(option);
					if (seen.has(key)) {
						return false;
					}
					seen.add(key);
					result.push(option);
					return true;
				};
				for (const option of options) {
					if (!push(option) || luIsEstablishmentOption(option)) {
						continue;
					}
					(children.get(option.id) ?? []).forEach(push);
				}
				return result;
			}),
		);
	}

	generateTrees(items: LuLegalEntityEstablishmentOption[]): TreeNode<LuLegalEntityEstablishmentOption>[] {
		const branchByLegalEntity = new Map<string, TreeNode<LuLegalEntityEstablishmentOption>>();
		const trees: TreeNode<LuLegalEntityEstablishmentOption>[] = [];

		for (const item of items) {
			if (luIsLegalEntityOption(item)) {
				// Unfoldable before anything is loaded: its establishments are fetched on unfold, so an
				// empty branch is not a leaf — until the answer says it has none, which makes it one.
				const branch: TreeNode<LuLegalEntityEstablishmentOption> = {
					node: item,
					children: [],
					expandable: (this.#allChildren.get(item.id)?.length ?? 1) > 0,
					// Unfolded straight away when a search reached it from below
					expanded: this.#expandedLegalEntityIds.has(item.id),
					// Shows a loading row while its establishments are on their way
					loading: this.#loadingLegalEntityIds.has(item.id),
					// Listed by a search only for the establishments it matched below it: the highlight
					// goes to the first of them, which is what was searched for
					ɵsearchContext: !!this.clue() && !this.#nameMatchedLegalEntityIds.has(item.id),
				};
				branchByLegalEntity.set(item.id, branch);
				trees.push(branch);
			}
		}

		for (const item of items) {
			if (luIsEstablishmentOption(item)) {
				branchByLegalEntity.get(item.legalEntity.id)?.children?.push({ node: item, children: [] });
			}
		}

		return trees;
	}

	/**
	 * Read off the establishment itself, which carries the reference to its legal entity: the badge of
	 * a folded row counts the selected establishments it holds, even those not loaded yet.
	 */
	isDescendant(option: LuLegalEntityEstablishmentOption, ancestor: LuLegalEntityEstablishmentOption): boolean {
		return luIsEstablishmentOption(option) && luIsLegalEntityOption(ancestor) && option.legalEntity.id === ancestor.id;
	}

	#onExpandedChange(option: LuLegalEntityEstablishmentOption, expanded: boolean): void {
		if (luIsEstablishmentOption(option)) {
			return;
		}

		if (expanded) {
			this.#expandedLegalEntityIds.add(option.id);
		} else {
			this.#expandedLegalEntityIds.delete(option.id);
		}

		// Fetched once per legal entity: folding a row back keeps its establishments, so unfolding it
		// again costs nothing, and one already on its way is waited for rather than asked for again.
		if (!expanded || this.#allChildren.has(option.id) || this.#loadingLegalEntityIds.has(option.id)) {
			this.#publishChildren();
			return;
		}

		this.#loadingLegalEntityIds.add(option.id);
		// Published before the fetch so the row reads as unfolded straight away: the tree is rebuilt
		// from the options, so a state only published on answer leaves the row folded meanwhile — and
		// every further unfold key press would ask for the same establishments again.
		this.#publishChildren();

		this.#fetchEstablishmentsOf(option.id)
			.pipe(
				takeUntil(this.destroy$),
				// Cleared before the children are published, so the rows they rebuild drop the loading row.
				// A failed fetch republishes too, or its loading row would stay forever
				finalize(() => {
					if (this.#loadingLegalEntityIds.delete(option.id)) {
						this.#publishChildren();
					}
				}),
			)
			.subscribe((establishments) => {
				this.#loadingLegalEntityIds.delete(option.id);
				this.#allChildren.set(option.id, establishments);
				this.#publishChildren();
			});
	}

	/**
	 * Every establishment of one legal entity, walked to the end. The cursor is held in the closure
	 * rather than by page index: the accumulator asks for pages one after another and never two at a
	 * time, so the last answer always holds the way into the next.
	 */
	#fetchEstablishmentsOf(legalEntityId: string): Observable<LuEstablishmentOption[]> {
		let cursor: string | null = null;
		return luAccumulatePages(() =>
			this.#fetchCollection<LuEstablishmentOption>(this.establishmentsUrl(), { ...this.#restrictionParams(), ['legalEntity.id']: legalEntityId }, 0, cursor).pipe(
				map((body) => {
					cursor = body.links?.next?.cursor ?? null;
					return {
						items: body.items ?? [],
						isLastPage: cursor === null,
					};
				}),
			),
		);
	}

	/**
	 * One request to a collection. `page` is a cursor, not an index: the first page is asked for
	 * without it, and every next one with the cursor the page before handed back.
	 */
	#fetchCollection<T>(url: string, params: Record<string, string | number | boolean> | null, page: number, cursor?: string | null): Observable<ApiCollection<T>> {
		const cursors = this.#cursorsByPage.get(url) ?? new Map<number, string>();
		this.#cursorsByPage.set(url, cursors);
		// No cursor recorded for this page means the collection ran out before it. The page was asked
		// for by the other collection of a search, which still has rows: answering empty leaves the
		// list to it, where asking without a cursor would serve the first page all over again.
		if (cursor === undefined && page > 0 && !cursors.has(page)) {
			return of({});
		}
		const pageCursor = cursor === undefined ? (page === 0 ? null : (cursors.get(page) ?? null)) : cursor;
		return this.httpClient
			.get<ApiCollection<T>>(url, {
				headers: { 'Api-Version': API_VERSION },
				params: {
					include: 'links',
					...params,
					limit: this.pageSize,
					...(pageCursor ? { page: pageCursor } : {}),
				},
			})
			.pipe(
				map((body) => {
					const next = body?.links?.next?.cursor;
					if (cursor === undefined && next) {
						cursors.set(page + 1, next);
					}
					return body ?? {};
				}),
			);
	}
}
