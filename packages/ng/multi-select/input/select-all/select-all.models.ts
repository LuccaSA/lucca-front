import { InjectionToken, Signal } from '@angular/core';
import { LuMultiSelectionMode } from '../../select.model';
import { ILuMultiSelectLabel } from '../../select.translate';

export type LuMultiSelectSearchResultsSelection = 'all' | 'some' | 'none';

export interface LuMultiSelectWithSelectAllContext {
	setSelectAll(value: boolean): void;
	setSearchResultsSelected(selected: boolean): void;
	clue: Signal<string>;
	searchResultsSelection: Signal<LuMultiSelectSearchResultsSelection>;
	searchResultsLoading: Signal<boolean>;
	mode: Signal<LuMultiSelectionMode>;
	values: Signal<unknown[]>;
	displayerLabelValue: Signal<string>;
	totalCount: Signal<number>;
	displayerCount: Signal<number | null>;
	intl: Signal<ILuMultiSelectLabel>;
}

export const MULTI_SELECT_WITH_SELECT_ALL_CONTEXT = new InjectionToken<LuMultiSelectWithSelectAllContext>('LuMultiSelectWithSelectAllContext');
