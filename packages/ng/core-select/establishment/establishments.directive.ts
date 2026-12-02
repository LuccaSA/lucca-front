import { HttpClient } from '@angular/common/http';
import { Directive, Injector, OnInit, computed, forwardRef, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { luBooleanAttribute, luNullableNumberAttribute, ɵeffectWithDeps } from '@lucca-front/ng/core';
import { CORE_SELECT_API_TOTAL_COUNT_PROVIDER, CoreSelectApiTotalCountProvider, LuOptionGrouping, applySearchDelimiter, luAccumulatePages, ɵLU_UNGROUPED_OPTIONS } from '@lucca-front/ng/core-select';
import { ALuCoreSelectApiDirective } from '@lucca-front/ng/core-select/api';
import { Observable, catchError, combineLatest, debounceTime, map, of, shareReplay, switchMap, tap } from 'rxjs';
import { LuEstablishmentGroupingComponent } from './establishment-grouping.component';
import { EstablishmentGroupingService } from './establishment-grouping.service';
import { LuEstablishmentOptionComponent } from './establishment-option.component';
import { LuCoreSelectEstablishment } from './models';
import { LU_CORE_SELECT_CURRENT_ESTABLISHMENT_ID } from './my-establishment.provider';

@Directive({
	// The attribute is already prefixed with "lu-simple-select" / "lu-multi-select"
	// eslint-disable-next-line @angular-eslint/directive-selector
	selector: 'lu-simple-select[establishments],lu-multi-select[establishments]',
	exportAs: 'luEstablishments',
	providers: [
		{
			provide: CORE_SELECT_API_TOTAL_COUNT_PROVIDER,
			useExisting: forwardRef(() => LuCoreSelectEstablishmentsDirective),
		},
	],
})
export class LuCoreSelectEstablishmentsDirective<T extends LuCoreSelectEstablishment = LuCoreSelectEstablishment>
	extends ALuCoreSelectApiDirective<T>
	implements OnInit, CoreSelectApiTotalCountProvider
{
	#groupingService = inject(EstablishmentGroupingService);
	#injector = inject(Injector);

	protected httpClient = inject(HttpClient);
	public readonly currentEstablishmentId = inject(LU_CORE_SELECT_CURRENT_ESTABLISHMENT_ID, { optional: true });

	readonly url = input<string>('/organization/structure/api/establishments');
	readonly filters = input<Record<string, string | number | boolean> | null>(null);
	/** @deprecated use `uniqueOperationIds` instead */
	readonly operationIds = input<readonly number[] | null>(null);
	readonly uniqueOperationIds = input<readonly number[] | null>(null);
	/** @deprecated use `uniqueOperationIds` instead */
	readonly appInstanceId = input(null, { transform: luNullableNumberAttribute });
	readonly searchDelimiter = input<string>(' ');
	/**
	 * Display the establishment of the current user as the first option, out of the legal unit groups, while the search is empty.
	 * The app must provide it with `provideCoreSelectCurrentEstablishmentId`, otherwise the option is not displayed.
	 */
	readonly displayMyEstablishmentOption = input(false, { transform: luBooleanAttribute });

	/**
	 * Scopes the list to a single legal unit, server side. The establishments of the other legal
	 * units are then neither listed nor reachable through a search, so a selection cannot mix two
	 * legal units — the constraint is imposed rather than assumed. Grouping is dropped along with
	 * it: a header repeating the one legal unit every option belongs to says nothing.
	 */
	readonly legalUnitId = input(null, { transform: luNullableNumberAttribute });

	protected readonly clue = toSignal(this.clue$);

	readonly #useGrouping = toSignal(this.#groupingService.useGrouping$, { initialValue: false });

	// Built once, so the effect below can tell the grouping it installed from one a consumer set.
	readonly #grouping: LuOptionGrouping<T, unknown> = {
		selector: (option) => (this.isMyEstablishmentOption(option) ? ɵLU_UNGROUPED_OPTIONS : option.legalUnitId),
		content: LuEstablishmentGroupingComponent,
	};

	/**
	 * Id of the establishment currently displayed as "My establishment", set along with the options page that displays it.
	 */
	readonly #myEstablishmentOptionId = signal<number | null>(null);

	constructor() {
		super();
		this.select.optionTpl.set(LuEstablishmentOptionComponent);
	}

	public override ngOnInit(): void {
		super.ngOnInit();
		this.initGrouping();
	}

	protected initGrouping() {
		ɵeffectWithDeps(
			[this.#useGrouping, this.legalUnitId],
			(useGrouping, legalUnitId) => {
				if (useGrouping && legalUnitId === null) {
					this.select.groupingSignal.set(this.#grouping);
				} else if (this.select.groupingSignal() === this.#grouping) {
					// Only ever clears the grouping it installed, never one the consumer declared.
					this.select.groupingSignal.set(undefined);
				}
			},
			{ injector: this.#injector },
		);
	}

	/**
	 * Params shared by every call: the restrictions that define which establishments are selectable,
	 * without the clue-dependent search and sort.
	 */
	readonly #restrictionParams = computed<Record<string, string | number | boolean>>(() => {
		const operationIds = this.operationIds();
		const uniqueOperationIds = this.uniqueOperationIds();
		const appInstanceId = this.appInstanceId();
		const legalUnitId = this.legalUnitId();
		return {
			...this.filters(),
			...(legalUnitId === null ? {} : { legalUnitId }),
			...(operationIds ? { operations: operationIds.join(',') } : {}),
			...(uniqueOperationIds ? { uniqueOperations: uniqueOperationIds.join(',') } : {}),
			...(appInstanceId ? { appInstanceId } : {}),
		};
	});

	/**
	 * Last lookup of the current user's establishment, reused as long as it was made with the same url and restrictions.
	 */
	#myEstablishmentLookup: { key: string; establishment$: Observable<T | null> } | null = null;

	/**
	 * Looks up the current user's establishment with the same restrictions as the options, so it is only displayed when selectable.
	 */
	#getMyEstablishment(currentEstablishmentId: number): Observable<T | null> {
		const restrictionParams = this.#restrictionParams();
		// An `id` filter restricts the selectable establishments too: the lookup must not override it
		const idFilter = restrictionParams['id'];
		if (idFilter !== undefined && !`${idFilter}`.split(',').some((id) => id.trim() === `${currentEstablishmentId}`)) {
			return of(null);
		}

		const url = this.url();
		const params = { ...restrictionParams, id: currentEstablishmentId };
		// Keyed on its params: when the restrictions change, the previous establishment may no longer be selectable
		const key = JSON.stringify({ url, params });
		if (this.#myEstablishmentLookup?.key !== key) {
			this.#myEstablishmentLookup = {
				key,
				establishment$: this.httpClient.get<T[] | { items: T[] }>(url, { params }).pipe(
					// A custom `url` may ignore `id`: only keep the expected establishment
					map((res) => ((Array.isArray(res) ? res : res?.items) ?? []).find((establishment) => establishment.id === currentEstablishmentId) ?? null),
					shareReplay(1),
				),
			};
		}

		// A failed lookup must not block the options it is combined with. Caught after the cache, so it is retried on the next first page
		return this.#myEstablishmentLookup.establishment$.pipe(catchError(() => of(null)));
	}

	/**
	 * Whether the option is the one displayed as "My establishment", at the top of the options.
	 */
	public isMyEstablishmentOption(option: T): boolean {
		return option.id === this.#myEstablishmentOptionId();
	}

	protected override getOptionsPage(params: Record<string, string | number | boolean> | null, page: number): Observable<{ items: T[]; isLastPage: boolean }> {
		const options$ = super.getOptionsPage(params, page);
		const currentEstablishmentId = this.currentEstablishmentId;

		if (!this.displayMyEstablishmentOption() || currentEstablishmentId === null || params?.['search']) {
			return options$.pipe(
				tap(() => {
					if (page === 0) {
						this.#myEstablishmentOptionId.set(null);
					}
				}),
			);
		}

		return combineLatest([this.#getMyEstablishment(currentEstablishmentId), options$]).pipe(
			tap(([myEstablishment]) => {
				if (page === 0) {
					this.#myEstablishmentOptionId.set(myEstablishment?.id ?? null);
				}
			}),
			map(([myEstablishment, { items, isLastPage }]) => {
				if (!myEstablishment) {
					return { items, isLastPage };
				}
				// "My establishment" is moved to the top of the options, so it's removed from its legal unit
				const otherItems = items.filter((establishment) => establishment.id !== myEstablishment.id);
				return { items: page === 0 ? [myEstablishment, ...otherItems] : otherItems, isLastPage };
			}),
		);
	}

	protected override buildParamsFromClue(clue: string): Observable<Record<string, string | number | boolean>> {
		// Use the clue parameter directly instead of reading from the async signal
		// to avoid stale params when selection triggers an immediate clue reset
		return of({
			...this.#restrictionParams(),
			...(clue ? { search: applySearchDelimiter(clue, this.searchDelimiter()), sort: 'name' } : { sort: 'legalunit.name,name' }),
		});
	}

	/**
	 * Establishments are grouped by legal unit, but the panel only knows the options of the pages it
	 * already loaded: a legal unit spanning several pages would be partially selected. Fetch the whole
	 * legal unit instead, page by page, so "select all" covers the options that are not rendered yet.
	 * Groups are only displayed when the clue is empty, hence the clue-less params.
	 */
	protected override getGroupOptions = (legalUnitId: unknown): Observable<T[]> => this.#getAllLegalUnitOptions(legalUnitId as number, 0);

	/**
	 * One page of the establishments of a single legal unit, sorted by name. Public so a select
	 * listing legal units and their establishments together can fetch a branch when it unfolds,
	 * rather than pulling every page the way the group select-all has to. `isLastPage` is reported
	 * because the page size is not part of the public surface.
	 *
	 * A custom `url` may ignore `legalUnitId`, so the page is filtered here too — but whether another
	 * one follows is read from the raw length, which is what the server actually paged.
	 */
	public getLegalUnitOptionsPage(legalUnitId: number, page: number): Observable<{ items: T[]; isLastPage: boolean }> {
		return this.getOptions({ ...this.#restrictionParams(), legalUnitId, sort: 'name' }, page).pipe(
			map((options) => ({
				items: options.filter((option) => option.legalUnitId === legalUnitId),
				isLastPage: options.length < this.pageSize,
			})),
		);
	}

	#getAllLegalUnitOptions(legalUnitId: number, page: number): Observable<T[]> {
		return luAccumulatePages((nextPage) => this.getLegalUnitOptionsPage(legalUnitId, nextPage), page);
	}

	protected override getOptions(params: Record<string, string | number | boolean> | null, page: number): Observable<T[]> {
		const options$ = this.httpClient
			.get<T[] | { items: T[] }>(this.url(), {
				params: {
					...params,
					page: page + 1,
					limit: this.pageSize,
				},
			})
			.pipe(map((res) => (Array.isArray(res) ? res : res?.items) ?? []));

		return this.#groupingService.useGrouping$.pipe(switchMap(() => options$));
	}

	protected override readonly paramsSignal = computed<Record<string, string | number | boolean>>(() => {
		const clue = this.clue();
		const searchDelimiter = this.searchDelimiter();
		return {
			...this.#restrictionParams(),
			...(clue
				? // When the clue is not empty, sort establishments by name
					{ search: applySearchDelimiter(clue, searchDelimiter), sort: 'name' }
				: // When the clue is empty, establishments are grouped by legal unit, so sort them by legal unit name and then by name
					{ sort: 'legalunit.name,name' }),
		};
	});
	protected override readonly params$: Observable<Record<string, string | number | boolean>> = toObservable(this.paramsSignal);

	public override readonly totalCount$ = toObservable(computed(() => ({ url: this.url(), filters: this.filters(), legalUnitId: this.legalUnitId() }))).pipe(
		debounceTime(250),
		switchMap(({ url, filters, legalUnitId }) =>
			this.httpClient.get<{ count: number }>(url, {
				params: {
					...filters,
					...(legalUnitId === null ? {} : { legalUnitId }),
					['fields.root']: 'count',
				},
			}),
		),
		map((res) => res?.count ?? 0),
	);

	protected override optionKey = (option: T) => option.id;
}
