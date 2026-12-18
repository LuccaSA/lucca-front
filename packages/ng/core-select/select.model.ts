import { Injectable, InjectionToken } from '@angular/core';
import { PortalContent } from '@lucca-front/ng/core';
import { Observable } from 'rxjs';

export interface SelectDataSourceParams {
	clue: string;
	/** Index of the request for the current clue, starting at 0. A cursor data source can ignore it. */
	page: number;
	/**
	 * `nextCursor` returned by the previous page for the same clue. Absent for the first page, hence after
	 * a clue or params change too, and for a data source that paginates by page number.
	 */
	cursor?: string;
}

/** Page returned by a data source that paginates by cursor, instead of a plain array. */
export interface SelectDataSourcePage<TOption> {
	items: readonly TOption[];
	/**
	 * Cursor of the next page, passed back as `cursor`. `null`, `undefined` or `''` on the last page.
	 * A page answering the very cursor it was asked with is the last one too.
	 */
	nextCursor?: string | null;
}

export interface SelectDataSource<TOption, TGroup = never> {
	/**
	 * Emits when the params behind `getOptions` changed, so the select resets and reloads from page 0
	 * with the current clue — a panel header toggle, a filter bound to an input…
	 *
	 * It must not emit on clue changes: those are the select's own business, debounce included, and an
	 * emission here would load the same page a second time.
	 */
	paramsChange?: Observable<unknown>;
	/** Optional debounce in ms for clue-based re-queries (useful for API data sources) */
	clueDebounceMs?: number;
	/**
	 * Whether `getOptions` answers page by page. When false, it emits the whole list at once and `page`
	 * is always 0: the select accumulates nothing, `nextPage` is only a request for more, and the loading
	 * row is left to the consumer through the `loading` input.
	 * @default true
	 */
	paginated?: boolean;
	/**
	 * Returns the options of a page:
	 * - a plain array to paginate by page number: the select stops after two empty pages in a row
	 * - a {@link SelectDataSourcePage} to paginate by cursor: the select passes `nextCursor` back as
	 *   `params.cursor` and stops when there is none. It requests the page after an empty one right away,
	 *   since an empty page leaves nothing to scroll
	 */
	getOptions(params: SelectDataSourceParams): Observable<readonly TOption[] | SelectDataSourcePage<TOption>>;
	/**
	 * Optional post-processing applied to the whole list of loaded options (all pages accumulated),
	 * every time it changes. Use it for decorations that can't be computed page by page —
	 * for example flagging homonyms, which requires seeing every loaded option at once.
	 */
	transformOptions?(options: readonly TOption[]): Observable<readonly TOption[]>;
	getTotalCount?(params: SelectDataSourceParams): Observable<number>;
	getGroupOptions?: [TGroup] extends [never] ? never : (group: TGroup) => Observable<readonly TOption[]>;
	reset?(): void;
}

export interface LuOptionContext<T> {
	$implicit: T;
}

export interface LuOptionGroupByContext<T, TGroup> {
	$implicit: LuOptionGroup<T, TGroup>;
}

export interface LuOptionGrouping<TOption, TGroup> {
	selector: (option: TOption) => TGroup;
	content: PortalContent<LuOptionGroupByContext<TOption, TGroup>>;
}

export interface LuOptionGroup<T, TGroup> {
	key: TGroup;
	options: T[];
}

/**
 * Group key that a grouping `selector` returns for options belonging to no group: the panels render
 * them at the top level, without a group header nor a "select all" action (eg. an option pinned above the groups).
 */
export const ɵLU_UNGROUPED_OPTIONS = Symbol('LuUngroupedOptions');

export type LuOptionComparer<T> = (a: T, b: T) => boolean;

export type CoreSelectAddOptionStrategy = 'never' | 'always' | 'if-empty-clue' | 'if-not-empty-clue';

/**
 * Feature flag gating the responsive dialog system as a whole: below the `XS` breakpoint the select
 * trigger becomes a button and its panel opens as a bottom sheet instead of a popover anchored to the
 * field.
 *
 * It defaults to `false`, so a consumer that provides nothing keeps the anchored popover at every
 * viewport size. Turn it on application-wide with `{ provide: SELECT_RESPONSIVE_DIALOG, useValue: true }`.
 */
export const SELECT_RESPONSIVE_DIALOG = new InjectionToken<boolean>('SELECT_RESPONSIVE_DIALOG', { factory: () => false });

export const SELECT_ID = new InjectionToken<number>('LuSelectPanelData');
export const SELECT_LABEL = new InjectionToken<HTMLLabelElement | undefined>('LuSelectLabel');
export const SELECT_LABEL_ID = new InjectionToken<string>('LuSelectLabelId');

/**
 * Contract behind {@link CORE_SELECT_API_TOTAL_COUNT_PROVIDER}: a directive fulfills it by declaring
 * a `totalCount$`, which the select-all of `lu-multi-select` then reads through the token. Providing
 * a count stays optional — see `ALuCoreSelectApiDirective.totalCount$`.
 */
export interface CoreSelectApiTotalCountProvider {
	totalCount$: Observable<number>;
}

export const CORE_SELECT_API_TOTAL_COUNT_PROVIDER = new InjectionToken<CoreSelectApiTotalCountProvider>('CoreSelectApiTotalCountProvider');

@Injectable({
	providedIn: 'root',
	useFactory: () => new DefaultIsSelectedStrategy(),
})
export abstract class ɵIsSelectedStrategy<TOption> {
	abstract isSelected(option: TOption, selectedOptions: TOption[], optionComparer: LuOptionComparer<TOption>): boolean;
	abstract isGroupSelected(options: TOption[], notSelectedOptions: TOption[]): boolean;
}

class DefaultIsSelectedStrategy<TOption> extends ɵIsSelectedStrategy<TOption> {
	isSelected(option: TOption, selectedOptions: TOption[], optionComparer: LuOptionComparer<TOption>): boolean {
		return selectedOptions.some((o) => optionComparer(o, option));
	}

	isGroupSelected(options: TOption[], notSelectedOptions: TOption[]): boolean {
		return !notSelectedOptions.length && notSelectedOptions.length !== options.length;
	}
}
