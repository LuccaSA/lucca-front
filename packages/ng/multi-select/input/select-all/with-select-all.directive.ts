import { computed, DestroyRef, Directive, effect, forwardRef, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { getIntlPluralLabel, isNil, LOCALE_PLURAL_RULES, LuPluralForms } from '@lucca-front/ng/core';
import { CORE_SELECT_API_TOTAL_COUNT_PROVIDER, LuOptionComparer, ɵIsSelectedStrategy } from '@lucca-front/ng/core-select';
import { EMPTY, finalize, Observable, of, take, takeUntil } from 'rxjs';
import { LuMultiSelection, LuMultiSelectionMode } from '../../select.model';
import { LuMultiSelectInputComponent } from '../select-input.component';
import { LuMultiSelectAllDisplayerComponent } from './multi-select-all-displayer.component';
import { LuMultiSelectAllHeaderComponent } from './multi-select-all-header.component';
import { LuMultiSelectSearchResultsSelection, LuMultiSelectWithSelectAllContext, MULTI_SELECT_WITH_SELECT_ALL_CONTEXT } from './select-all.models';

@Directive({
	// eslint-disable-next-line @angular-eslint/directive-selector
	selector: 'lu-multi-select[withSelectAll]',
	providers: [
		{
			provide: ɵIsSelectedStrategy,
			useExisting: forwardRef(() => LuMultiSelectWithSelectAllDirective),
		},
		{
			provide: MULTI_SELECT_WITH_SELECT_ALL_CONTEXT,
			useExisting: forwardRef(() => LuMultiSelectWithSelectAllDirective),
		},
	],
})
export class LuMultiSelectWithSelectAllDirective<TValue> extends ɵIsSelectedStrategy<TValue> implements LuMultiSelectWithSelectAllContext {
	readonly select = inject<LuMultiSelectInputComponent<TValue>>(LuMultiSelectInputComponent);
	readonly intl = this.select.intl;

	private readonly pluralRules = inject(LOCALE_PLURAL_RULES);
	readonly #destroyRef = inject(DestroyRef);

	/**
	 * @deprecated use withSelectAllDisplayerLabelFn
	 */
	readonly displayerLabel = input<string>(undefined, { alias: 'withSelectAllDisplayerLabel' });
	readonly displayerLabelFn = input<(count: number) => string | LuPluralForms>(undefined, { alias: 'withSelectAllDisplayerLabelFn' });

	readonly displayerLabelValue = computed(() => {
		const label = this.displayerLabelFn();
		const count = this.displayerCount();
		if (label) {
			const result = label(count ?? 0);
			return typeof result === 'string' ? result : getIntlPluralLabel(this.pluralRules, result, count ?? 0);
		}
		return `${count} ${this.displayerLabel()}`;
	});

	readonly #mode = signal<LuMultiSelectionMode>('none');
	readonly #values = signal<TValue[]>([]);

	readonly mode = this.#mode.asReadonly();
	readonly values = this.#values.asReadonly();
	readonly totalCount = toSignal(inject(CORE_SELECT_API_TOTAL_COUNT_PROVIDER).totalCount$, { initialValue: 0 });
	readonly clueChange = toSignal(this.select.clue$);
	readonly clue = computed(() => this.clueChange() ?? '');
	readonly #options = computed<readonly TValue[]>(() => this.select.options() ?? []);

	readonly #canSelectSearchResults = computed(() => {
		const dataSource = this.select.dataSource();
		return !!dataSource.getAllOptions || dataSource.paginated === false;
	});
	// The options displayed while a new search is debounced or loading are still those of the previous one
	readonly #loadedOptionsClue = signal<string | null>(null);
	readonly #loadedSearchResults = computed<readonly TValue[]>(() => {
		const clue = this.clue();
		return clue && this.#loadedOptionsClue() === clue ? (this.select.dataSourceOptions() ?? []) : [];
	});
	readonly #searchResultsLoading = signal(false);
	readonly searchResultsLoading = this.#searchResultsLoading.asReadonly();

	readonly searchResultsSelection = computed<LuMultiSelectSearchResultsSelection>(() => {
		if (this.#mode() === 'all') {
			return 'all';
		}
		const results = this.#loadedSearchResults();
		const selectedValues = this.select.valueSignal() ?? [];
		const optionComparer = this.select.optionComparer();
		const selectedCount = results.filter((option) => this.isSelected(option, selectedValues, optionComparer)).length;
		if (selectedCount === 0) {
			return 'none';
		}
		return selectedCount === results.length ? 'all' : 'some';
	});

	readonly singleRemainingOption = computed<TValue | undefined>(() => {
		const options = this.#options();

		const excludedValues = this.#values();

		if (this.#mode() !== 'exclude' || options.length !== this.totalCount() || options.length - excludedValues.length !== 1) {
			return undefined;
		}

		return options.find((option) => !excludedValues.some((excluded) => this.select.optionComparer()(excluded, option)));
	});

	// When searching, the header selects the search results, so it needs some to act on
	readonly #showPanelHeader = computed(() => {
		if (isNil(this.clueChange())) {
			return true;
		}
		return this.clue() ? this.#canSelectSearchResults() && this.#loadedSearchResults().length > 0 : this.totalCount() !== 0;
	});
	readonly #hasValue = computed(() => this.mode() !== 'none');

	readonly #valuesCount = computed(() => this.values().length);
	readonly displayerCount = computed(() => {
		switch (this.mode()) {
			case 'all':
				return this.totalCount();
			case 'include':
				return this.#valuesCount();
			case 'exclude':
				return this.totalCount() - this.#valuesCount();
			case 'none':
				return null;
		}
	});

	readonly #selectAllValue = computed<LuMultiSelection<TValue>>(() => {
		const mode = this.#mode();
		return mode === 'all' || mode === 'none' ? { mode } : { mode, values: this.#values() };
	});

	// Keep the original registerOnChange / writeValue / clearValye methods
	readonly #selectRegisterOnChange = this.select.registerOnChange.bind(this.select) as LuMultiSelectInputComponent<TValue>['registerOnChange'];
	readonly #selectWriteValue = this.select.writeValue.bind(this.select) as LuMultiSelectInputComponent<TValue>['writeValue'];
	readonly #selectClearValue = this.select.clearValue.bind(this.select) as LuMultiSelectInputComponent<TValue>['clearValue'];

	#onChange?: (values: LuMultiSelection<TValue>) => void;

	constructor() {
		super();

		effect(() => {
			this.select.dataSourceOptions();
			this.#loadedOptionsClue.set(untracked(() => this.clue()));
		});

		effect(() => {
			if (this.#showPanelHeader()) {
				this.select.panelHeaderTpl.set(LuMultiSelectAllHeaderComponent);
			} else {
				this.select.panelHeaderTpl.set(undefined);
			}
		});

		(this.select as { registerOnChange: (fn: (value: TValue[] | LuMultiSelection<TValue>) => void) => void }).registerOnChange = (fn) => this.registerOnChange(fn);
		this.select.writeValue = (value) => this.writeValue(value);
		this.select.clearValue = ($event) => this.clearValue($event);

		this.select.panelHeaderTpl.set(LuMultiSelectAllHeaderComponent);
		this.select.valuesTpl.set(LuMultiSelectAllDisplayerComponent);
		this.select.hasValue = () => this.#hasValue();
		this.select.isFilterPillEmpty = computed(() => !this.#hasValue());
		// The default value isn't supported with select all: clearing keeps emptying the selection
		this.select.isFilterPillDefault = signal(false);
		this.select.getClearedValue = () => [];
		this.select.useSingleOptionDisplayer = computed(() => this.#mode() === 'include' || this.singleRemainingOption() !== undefined);
		this.select.singleOptionForDisplay = computed(() => (this.#mode() === 'include' && this.#valuesCount() === 1 ? this.select.valueSignal()?.[0] : this.singleRemainingOption()));
		this.select.valueLength = computed(() => this.displayerCount() ?? 0);
	}

	setSelectAll(selectAll: boolean): void {
		this.#selectWriteValue([]);

		if (this.#values().length) {
			this.#values.set([]);
		}

		if (selectAll) {
			this.select.focusInput$.next({ keepClue: true });
		}

		this.#mode.set(selectAll ? 'all' : 'none');
		this.#onChange?.(this.#selectAllValue());
	}

	setSearchResultsSelected(selected: boolean): void {
		if (this.#searchResultsLoading()) {
			return;
		}

		const clue = this.clue();
		const dataSource = this.select.dataSource();
		const results$: Observable<readonly TValue[]> = dataSource.getAllOptions ? dataSource.getAllOptions(clue) : of(this.#loadedSearchResults());

		this.#searchResultsLoading.set(true);
		results$
			.pipe(
				take(1),
				takeUntil(dataSource.paramsChange ?? EMPTY),
				finalize(() => this.#searchResultsLoading.set(false)),
				takeUntilDestroyed(this.#destroyRef),
			)
			// On error, the selection is left untouched rather than applied to a partial list of results
			.subscribe({
				next: (results) => {
					// The search, the filters or the data source changed in the meantime: these results are no longer the ones displayed
					if (this.clue() === clue && this.select.dataSource() === dataSource) {
						this.#applySearchResults(results, selected);
					}
				},
				error: () => undefined,
			});
	}

	#applySearchResults(results: readonly TValue[], selected: boolean): void {
		const mode = this.#mode();
		if (selected ? mode === 'all' : mode === 'none') {
			return;
		}

		// Values are the selected options in "include" mode, the unselected ones in "exclude" mode
		const values = mode === 'include' || mode === 'exclude' ? this.#values() : [];
		const optionComparer = this.select.optionComparer();
		const isResult = (value: TValue) => results.some((result) => optionComparer(result, value));
		const addResultsToValues = selected ? mode !== 'exclude' : mode !== 'include';
		const nextValues = addResultsToValues ? [...values, ...results.filter((result) => !values.some((value) => optionComparer(value, result)))] : values.filter((value) => !isResult(value));

		this.#selectWriteValue(nextValues);
		this.#onSelectValuesChange(nextValues);
		this.select.focusInput();
	}

	override isSelected(option: TValue, selectedOptions: TValue[], optionComparer: LuOptionComparer<TValue>): boolean {
		switch (this.#mode()) {
			case 'all':
				return true;
			case 'include':
				return selectedOptions.some((o) => optionComparer(o, option));
			case 'exclude':
				return !selectedOptions.some((o) => optionComparer(o, option));
			case 'none':
				return false;
		}
	}

	override isGroupSelected(_options: TValue[], notSelectedOptions: TValue[]): boolean {
		switch (this.#mode()) {
			case 'all':
				return true;
			case 'include':
				return notSelectedOptions.length === 0;
			case 'exclude':
				return notSelectedOptions.length > 0;
			case 'none':
				return false;
		}
	}

	registerOnChange(fn: (value: TValue[] | LuMultiSelection<TValue>) => void): void {
		this.#onChange = fn;

		this.#selectRegisterOnChange((values: TValue[]) => this.#onSelectValuesChange(values));
	}

	#onSelectValuesChange(values: TValue[]): void {
		this.#values.set(values);
		const oldMode = this.#mode();
		this.#mode.set(this.#getNextMode(oldMode, values));
		this.#onChange?.(this.#selectAllValue());

		// When all values are selected/unselected one by one, we should reset internal select value to avoid weird behavior when selecting/unselecting after that
		if (values.length && (this.#mode() === 'all' || this.#mode() === 'none')) {
			this.#selectWriteValue([]);
		}
	}

	writeValue(value: TValue[] | LuMultiSelection<TValue>): void {
		if (Array.isArray(value)) {
			throw new Error('MultiSelectWithSelectAllDirective does not support array values. The form value or ngModel must be a LuMultiSelection<TValue>.');
		}

		let mode: LuMultiSelectionMode;
		let values: TValue[];

		if (!value) {
			values = [];
			mode = 'none';
		} else {
			values = value.mode === 'exclude' || value.mode === 'include' ? value.values : [];
			mode = value.mode;
		}

		this.#selectWriteValue(values);
		this.#mode.set(mode);
		this.#values.set(values);
	}

	clearValue($event?: Event): void {
		this.#mode.set('none');
		this.#selectClearValue($event);
	}

	#getNextMode(fromMode: LuMultiSelectionMode, values: TValue[]): LuMultiSelectionMode {
		// When none selected, "include" -> "none" and "exclude" -> "all"
		if (values.length === 0) {
			return fromMode === 'include' || fromMode === 'none' ? 'none' : 'all';
		}

		const allSelected = values.length === this.totalCount();

		// When all selected, "include" -> "all" and "exclude" -> "none"
		if (allSelected) {
			return fromMode === 'include' || fromMode === 'none' ? 'all' : 'none';
		}

		// The first value selected will transition from "all" to "exclude"
		if (fromMode === 'all') {
			return 'exclude';
		}

		// The first value selected will transition from "none" to "include"
		if (fromMode === 'none') {
			return 'include';
		}

		// No match, keep the same mode
		return fromMode;
	}
}
