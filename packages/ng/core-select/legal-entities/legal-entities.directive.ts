import { HttpClient } from '@angular/common/http';
import { Directive, OnInit, computed, forwardRef, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { luBooleanAttribute, ɵeffectWithDeps } from '@lucca-front/ng/core';
import { CORE_SELECT_API_TOTAL_COUNT_PROVIDER, CoreSelectApiTotalCountProvider, applySearchDelimiter } from '@lucca-front/ng/core-select';
import { ALuCoreSelectApiDirective } from '@lucca-front/ng/core-select/api';
import { Observable, debounceTime, map, of, switchMap } from 'rxjs';
import { ARCHIVED_LEGAL_ENTITIES_CONTEXT, LuCoreSelectArchivedLegalEntitiesComponent } from './archived-legal-entities.component';
import { LuCoreSelectLegalEntity } from './models';

@Directive({
	// The attribute is already prefixed with "lu-simple-select" / "lu-multi-select"
	// eslint-disable-next-line @angular-eslint/directive-selector
	selector: 'lu-simple-select[legalEntities],lu-multi-select[legalEntities]',
	exportAs: 'luLegalEntities',
	providers: [
		{
			provide: CORE_SELECT_API_TOTAL_COUNT_PROVIDER,
			useExisting: forwardRef(() => LuCoreSelectLegalEntitiesDirective),
		},
		{
			provide: ARCHIVED_LEGAL_ENTITIES_CONTEXT,
			useExisting: forwardRef(() => LuCoreSelectLegalEntitiesDirective),
		},
	],
})
export class LuCoreSelectLegalEntitiesDirective<T extends LuCoreSelectLegalEntity = LuCoreSelectLegalEntity> extends ALuCoreSelectApiDirective<T> implements OnInit, CoreSelectApiTotalCountProvider {
	protected httpClient = inject(HttpClient);

	readonly url = input<string>('/organization/structure/api/legal-units');
	readonly filters = input<Record<string, string | number | boolean> | null>(null);
	readonly uniqueOperationIds = input<readonly number[] | null>(null);
	readonly searchDelimiter = input<string>(' ');
	readonly enableArchivedLegalEntities = input(false, { transform: luBooleanAttribute });

	readonly includeArchivedLegalEntities = signal(false);

	protected readonly clue = toSignal(this.clue$);

	constructor() {
		super();
		ɵeffectWithDeps([this.enableArchivedLegalEntities], (enableArchivedLegalEntities) =>
			this.select.panelHeaderTpl.set(enableArchivedLegalEntities ? LuCoreSelectArchivedLegalEntitiesComponent : undefined),
		);
	}

	protected override buildParamsFromClue(clue: string): Observable<Record<string, string | number | boolean>> {
		// Use the clue parameter directly instead of reading from the async signal
		// to avoid stale params when selection triggers an immediate clue reset
		return of({
			...this.filters(),
			sort: 'name',
			...(clue ? { search: applySearchDelimiter(clue, this.searchDelimiter()) } : {}),
			...(this.uniqueOperationIds() ? { uniqueOperations: this.uniqueOperationIds()!.join(',') } : {}),
			...(this.includeArchivedLegalEntities() ? { isArchived: true } : {}),
		});
	}

	protected override getOptions(params: Record<string, string | number | boolean> | null, page: number): Observable<readonly T[]> {
		return this.httpClient
			.get<{ items: T[] }>(this.url(), {
				params: {
					...params,
					page: page + 1,
					limit: this.pageSize,
				},
			})
			.pipe(map((res) => res?.items ?? []));
	}

	protected override readonly paramsSignal = computed<Record<string, string | number | boolean>>(() => {
		const uniqueOperationIds = this.uniqueOperationIds();
		const clue = this.clue();
		const includeArchivedLegalEntities = this.includeArchivedLegalEntities();
		return {
			...this.filters(),
			sort: 'name',
			...(clue ? { search: applySearchDelimiter(clue, this.searchDelimiter()) } : {}),
			...(uniqueOperationIds ? { uniqueOperations: uniqueOperationIds.join(',') } : {}),
			...(includeArchivedLegalEntities ? { isArchived: true } : {}),
		};
	});
	protected override readonly params$: Observable<Record<string, string | number | boolean>> = toObservable(this.paramsSignal);

	public override readonly totalCount$ = toObservable(computed(() => ({ url: this.url(), filters: this.filters() }))).pipe(
		debounceTime(250),
		switchMap(({ url, filters }) =>
			this.httpClient.get<{ count: number }>(url, {
				params: {
					...filters,
					['fields.root']: 'count',
				},
			}),
		),
		map((res) => res?.count ?? 0),
	);

	protected override optionKey = (option: T) => option.id;
}
