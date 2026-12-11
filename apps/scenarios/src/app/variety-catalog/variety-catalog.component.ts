import { DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { ButtonComponent } from '@lucca-front/ng/button';
import { ContainerComponent } from '@lucca-front/ng/container';
import {
	DataTableBodyComponent,
	DataTableComponent,
	DataTableHeadComponent,
	DataTableRowCellComponent,
	DataTableRowCellHeaderComponent,
	DataTableRowComponent,
	DataTableSort,
} from '@lucca-front/ng/data-table';
import { EmptyStateSectionComponent } from '@lucca-front/ng/empty-state';
import { FilterBarComponent, FilterPillAddonBeforeDirective, FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { TextInputComponent } from '@lucca-front/ng/forms';
import { MainLayoutBlockComponent, MainLayoutComponent } from '@lucca-front/ng/main-layout';
import { LuMultiSelectInputComponent } from '@lucca-front/ng/multi-select';
import { PageHeaderComponent } from '@lucca-front/ng/page-header';
import { PaginationComponent } from '@lucca-front/ng/pagination';
import { SegmentedControlComponent, SegmentedControlFilterComponent } from '@lucca-front/ng/segmented-control';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { SkeletonDataTableComponent } from '@lucca-front/ng/skeleton';
import { LuUserDisplayPipe } from '@lucca-front/ng/user';
import { EMPTY, filter, map, Subject, switchMap, timer } from 'rxjs';
import { GardenersDirective } from '../harvest-planning/gardeners.directive';
import { Gardener, VarietyKind } from '../harvest-planning/harvest-planning.data';
import { gardenersUrl } from '../harvest-planning/harvest-planning.handlers';
import { CatalogPage, catalogPageSize, Season, seasonLabel, seasons } from './variety-catalog.data';
import { filtersFromUrl, pageFromUrl, toApiParams, toQueryParams, VarietyFilters } from './variety-catalog.filters';
import { catalogUrl } from './variety-catalog.handlers';

interface SeasonOption {
	id: Season;
	name: string;
}

/** Answer of the people API to a search by id */
interface GardenersAnswer {
	data: { items: { item: Gardener }[] };
}

/**
 * Seed catalog of the community garden: a paginated list of varieties, filtered by kind, sowing season,
 * referent and name, sorted by name. The URL holds the filters, the sort and the page: a filter replaces
 * the current history entry, a page of the pagination adds one and names the browser tab. The page is
 * only made of Lucca Front components.
 */
@Component({
	selector: 'app-variety-catalog',
	templateUrl: './variety-catalog.component.html',
	imports: [
		DecimalPipe,
		FormsModule,
		ButtonComponent,
		ContainerComponent,
		DataTableComponent,
		DataTableHeadComponent,
		DataTableBodyComponent,
		DataTableRowComponent,
		DataTableRowCellHeaderComponent,
		DataTableRowCellComponent,
		EmptyStateSectionComponent,
		FilterBarComponent,
		FilterPillComponent,
		FilterPillAddonBeforeDirective,
		FormFieldComponent,
		GardenersDirective,
		LuMultiSelectInputComponent,
		LuSimpleSelectInputComponent,
		LuUserDisplayPipe,
		MainLayoutComponent,
		MainLayoutBlockComponent,
		PageHeaderComponent,
		PaginationComponent,
		SegmentedControlComponent,
		SegmentedControlFilterComponent,
		SkeletonDataTableComponent,
		TextInputComponent,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VarietyCatalogComponent {
	readonly #router = inject(Router);
	readonly #route = inject(ActivatedRoute);

	readonly #queryParams = toSignal(this.#route.queryParamMap, { requireSync: true });
	readonly filters = computed(() => filtersFromUrl(this.#queryParams()));
	readonly page = computed(() => pageFromUrl(this.#queryParams()));

	readonly #catalog = httpResource<CatalogPage>(() => ({ url: catalogUrl, params: toApiParams(this.filters(), this.page()) }));
	readonly loading = this.#catalog.isLoading;
	readonly varieties = computed(() => (this.#catalog.hasValue() ? this.#catalog.value().items : []));
	/** The count of the last answer, kept while the next one loads so the pagination does not jump: unknown until the first one */
	readonly count = linkedSignal<number | undefined, number | undefined>({
		source: () => (this.#catalog.hasValue() ? this.#catalog.value().count : undefined),
		computation: (count, previous) => count ?? previous?.value,
	});
	/** Announced by the filter bar once the varieties are loaded */
	readonly resultsCount = computed(() => (this.loading() ? null : (this.count() ?? null)));
	readonly from = computed(() => (this.page() - 1) * catalogPageSize + 1);
	readonly to = computed(() => Math.min(this.page() * catalogPageSize, this.count() ?? 0));

	/** The stock column, the fifth one, is aligned at the end */
	readonly skeletonColsAlign = { 4: 'end' } as const;

	readonly kindView = computed(() => this.filters().kind ?? 'all');

	readonly seasonOptions: SeasonOption[] = seasons.map((season) => ({ id: season, name: seasonLabel(season) }));
	readonly selectedSeasons = computed(() => this.seasonOptions.filter((option) => this.filters().sowingSeasons.includes(option.id)));
	readonly seasonsPluralFn = (count: number): string => `${count} saisons`;
	readonly seasonNames = (sowingSeasons: Season[]): string => sowingSeasons.map(seasonLabel).join(', ');

	/** The URL only holds the id of the referent: the people picked in the select are known, the others are fetched. */
	readonly #knownGardeners = signal(new Map<number, Gardener>());
	readonly #fetchedReferent = httpResource<GardenersAnswer>(() => {
		const referentId = this.filters().referentId;
		return referentId && !this.#knownGardeners().has(referentId) ? { url: gardenersUrl, params: { id: referentId } } : undefined;
	});
	readonly referent = computed(() => {
		const referentId = this.filters().referentId;
		if (!referentId) {
			return null;
		}
		return this.#knownGardeners().get(referentId) ?? (this.#fetchedReferent.hasValue() ? this.#fetchedReferent.value().data.items[0]?.item : null) ?? null;
	});

	/** What is typed in the search field, sent to the URL once typing pauses */
	readonly searchDraft = linkedSignal(() => this.filters().search ?? '');
	/** A search typed and not sent yet, or `null` to drop it */
	readonly #searchInput = new Subject<string | null>();

	readonly nameSort = computed<DataTableSort>(() => {
		const sort = this.filters().sort;
		return sort === 'name' ? 'ascending' : sort === '-name' ? 'descending' : 'none';
	});

	private readonly searchField = viewChild.required(TextInputComponent);

	constructor() {
		this.#searchInput
			.pipe(
				switchMap((search) => (search === null ? EMPTY : timer(300).pipe(map(() => search)))),
				takeUntilDestroyed(),
			)
			.subscribe((search) => this.#filter({ search: search || null }));

		// Back and forward restore a view: a search typed before must not overwrite it
		this.#router.events
			.pipe(
				filter((event) => event instanceof NavigationStart && event.navigationTrigger === 'popstate'),
				takeUntilDestroyed(),
			)
			.subscribe(() => this.#searchInput.next(null));

		// A page past the last one, from an old link or after the catalog shrank, gives way to the last page
		effect(() => {
			if (!this.#catalog.hasValue()) {
				return;
			}
			const { items, count } = this.#catalog.value();
			const lastPage = Math.max(1, Math.ceil(count / catalogPageSize));
			if (!items.length && this.page() > lastPage) {
				void this.#router.navigate([], { relativeTo: this.#route, queryParams: toQueryParams(this.filters(), lastPage), replaceUrl: true });
			}
		});
	}

	setKind(kind: VarietyKind | 'all'): void {
		this.#filter({ kind: kind === 'all' ? null : kind });
	}

	setSowingSeasons(options: SeasonOption[]): void {
		this.#filter({ sowingSeasons: options.map((option) => option.id) });
	}

	setReferent(referent: Gardener | null): void {
		if (referent) {
			this.#knownGardeners.update((gardeners) => new Map(gardeners).set(referent.id, referent));
		}
		this.#filter({ referentId: referent?.id ?? null });
	}

	search(search: string): void {
		this.searchDraft.set(search);
		this.#searchInput.next(search);
	}

	sortByName(sort: DataTableSort): void {
		this.#filter({ sort: sort === 'ascending' ? 'name' : sort === 'descending' ? '-name' : null });
	}

	/** The reset button goes away with the empty state: focus moves to the search field, which led there most of the time. */
	async resetFilters(): Promise<void> {
		this.#searchInput.next(null);
		await this.#router.navigate([], { relativeTo: this.#route, replaceUrl: true });
		this.searchField().inputElementRef().nativeElement.focus();
	}

	/** A page of the pagination is a new history entry. Not while loading: the count may be the one of the previous filters. */
	goToPage(page: number): void {
		if (this.loading()) {
			return;
		}
		void this.#router.navigate([], { relativeTo: this.#route, queryParams: toQueryParams(this.filters(), page) });
	}

	/** A filter replaces the current history entry, and leads back to the first page. */
	#filter(change: Partial<VarietyFilters>): void {
		void this.#router.navigate([], { relativeTo: this.#route, queryParams: toQueryParams({ ...this.filters(), ...change }, 1), replaceUrl: true });
	}
}
