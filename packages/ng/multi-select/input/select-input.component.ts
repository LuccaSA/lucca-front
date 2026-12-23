import { AsyncPipe, CommonModule } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	computed,
	forwardRef,
	inject,
	input,
	LOCALE_ID,
	model,
	OnDestroy,
	OnInit,
	Signal,
	signal,
	TemplateRef,
	Type,
	viewChild,
	ViewContainerRef,
	ViewEncapsulation,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ClearComponent } from '@lucca-front/ng/clear';
import { getIntlPluralLabel, intlInputOptions, isNotNil, LOCALE_PLURAL_RULES, luBooleanAttribute, luNumberAttribute, LuPluralForms } from '@lucca-front/ng/core';
import { ALuSelectInputComponent, LU_CORE_SELECT_TRANSLATIONS, LuOptionContext, provideLuSelectLabelsAndIds, ɵLuOptionOutletDirective } from '@lucca-front/ng/core-select';
import { provideLuDialog } from '@lucca-front/ng/dialog';
import { FILTER_PILL_INPUT_COMPONENT, FilterPillDisplayerDirective, FilterPillLabelDirective } from '@lucca-front/ng/filter-pills/core';
import { ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent } from '@lucca-front/ng/form-field';
import { LuTooltipModule } from '@lucca-front/ng/tooltip';
import { IconComponent } from '@lucca/prisme/icon';
import { Subject } from 'rxjs';
import { LuMultiSelectDefaultDisplayerComponent } from '../displayer';
import { LU_MULTI_SELECT_TRANSLATIONS } from '../select.translate';
import { listSeparators } from '../select.utils';
import { LuMultiSelectPanelRefFactory } from './panel-ref.factory';
import { LuMultiSelectPanelRef } from './panel.model';

@Component({
	selector: 'lu-multi-select',
	templateUrl: './select-input.component.html',
	styleUrl: './select-input.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [
		AsyncPipe,
		LuTooltipModule,
		ɵLuOptionOutletDirective,
		FilterPillDisplayerDirective,
		FilterPillLabelDirective,
		ClearComponent,
		CommonModule,
		ɵPresentationNoValueComponent,
		ɵPresentationDisplayDefaultDirective,
		IconComponent,
	],
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => LuMultiSelectInputComponent),
			multi: true,
		},
		{
			provide: ALuSelectInputComponent,
			useExisting: forwardRef(() => LuMultiSelectInputComponent),
		},
		provideLuSelectLabelsAndIds(),
		LuMultiSelectPanelRefFactory,
		// Below the `XS` breakpoint the panel opens as a dialog in `sheet` mode.
		provideLuDialog(),
		{
			provide: FILTER_PILL_INPUT_COMPONENT,
			useExisting: forwardRef(() => LuMultiSelectInputComponent),
		},
	],
	host: {
		class: 'multiSelect',
		'[class.mod-filterPill]': 'filterPillClass',
		'(keydown.control.enter)': 'selectParentOnly()',
		'(keydown.shift.enter)': 'selectChildrenOnly()',
	},
	encapsulation: ViewEncapsulation.None,
})
export class LuMultiSelectInputComponent<T> extends ALuSelectInputComponent<T, T[]> implements ControlValueAccessor, OnDestroy, OnInit {
	readonly intl = input(...intlInputOptions(LU_CORE_SELECT_TRANSLATIONS, LU_MULTI_SELECT_TRANSLATIONS));

	showColon: false;

	readonly valuesTpl = model<TemplateRef<LuOptionContext<T[]>> | Type<unknown>>(LuMultiSelectDefaultDisplayerComponent);

	readonly maxValuesShown = input(50, { transform: luNumberAttribute });

	/**
	 * Keeps the search after a selection instead of clearing it.
	 * Defaults to `true` with the `establishments`, `departments` and `jobQualifications` directives, `false` otherwise.
	 */
	readonly keepSearchAfterSelection = input<boolean | null, boolean | `${boolean}` | '' | null | undefined>(null, {
		transform: (value) => (isNotNil(value) ? luBooleanAttribute(value) : null),
	});

	private readonly pluralRules = inject(LOCALE_PLURAL_RULES);

	/**
	 * @deprecated use filterPillLabelPluralFn
	 */
	readonly filterPillLabelPlural = input<string>();
	readonly filterPillLabelPluralFn = input<(count: number) => string | LuPluralForms>();

	readonly filterPillLabelPluralValue = computed(() => {
		const label = this.filterPillLabelPluralFn();
		const count = this.valueLength();
		if (label) {
			const result = label(count);
			return typeof result === 'string' ? result : getIntlPluralLabel(this.pluralRules, result, count);
		}
		const deprecatedLabel = this.filterPillLabelPlural();
		return deprecatedLabel ? `${count} ${deprecatedLabel}` : `${count}`;
	});

	override readonly selectParent$ = new Subject<void>();
	override readonly selectChildren$ = new Subject<void>();
	override readonly expandOption$ = new Subject<void>();
	override readonly collapseOption$ = new Subject<void>();

	public get filterPillClass() {
		return this.filterPillMode;
	}

	readonly hideCombobox = computed(() => (this.valueSignal()?.length ?? 0) > 1);

	readonly filterPillPanelAnchorRef = viewChild('filterPillPanelAnchor', { read: ViewContainerRef });

	// eslint-disable-next-line @angular-eslint/prefer-signals
	override isFilterPillEmpty = computed(() => {
		const valueSignal = this.valueSignal();
		return !valueSignal || valueSignal.length === 0;
	});

	// Not readonly: `withSelectAll` replaces it, the default value not being supported in that mode
	override isFilterPillDefault: Signal<boolean> = computed(() => {
		const defaultValue = this.defaultValue();
		const value = this.valueSignal();
		if (!defaultValue || !value || defaultValue.length !== value.length) {
			return false;
		}
		const comparer = this.optionComparer();
		// Each default option matches a single selected one, so duplicates are counted
		const unmatchedDefaults = [...defaultValue];
		return value.every((option) => {
			const index = unmatchedDefaults.findIndex((defaultOption) => comparer(option, defaultOption));
			return index !== -1 && unmatchedDefaults.splice(index, 1).length > 0;
		});
	});

	// Not readonly: `withSelectAll` replaces it, the default value not being supported in that mode
	getClearedValue: () => T[] = () => this.defaultValue() ?? [];

	// eslint-disable-next-line @angular-eslint/prefer-signals
	public valueLength = computed(() => this.valueSignal()?.length ?? 0);
	// eslint-disable-next-line @angular-eslint/prefer-signals
	public useSingleOptionDisplayer: Signal<boolean> = signal(true);
	public singleOptionForDisplay: Signal<T | undefined> = computed(() => this.valueSignal()?.[0]);
	override _value: T[] = [];

	#listFormat = new Intl.ListFormat(inject(LOCALE_ID));

	protected readonly presentationSeparators = computed(() => listSeparators(this.#listFormat, this.valueSignal()?.length ?? 0));

	public override get panelRef(): LuMultiSelectPanelRef<T> | undefined {
		return this._panelRef;
	}

	protected override _panelRef?: LuMultiSelectPanelRef<T>;

	protected panelRefFactory = inject(LuMultiSelectPanelRefFactory);

	/**
	 * This is used to tell the displayer to focus on the input element
	 * keepClue is used to avoid triggering an update which would open the panel,
	 * mainly for when we want to focus without opening the panel
	 */
	public readonly focusInput$ = new Subject<void | { keepClue: boolean }>();

	public readonly emptyClue$ = new Subject<void>();

	public selectParentOnly() {
		this.selectParent$.next();
	}

	public selectChildrenOnly() {
		this.selectChildren$.next();
	}

	public override focusInput(): void {
		// In bottom sheet mode the sheet's own search input holds focus; routing focus back to the covered
		// field displayer (e.g. after toggling an option) would steal it and pop the mobile keyboard there.
		if (this.bottomSheetMode()) {
			return;
		}
		this.focusInput$.next({ keepClue: true });
	}

	public override emptyClue(): void {
		this.emptyClue$.next();
	}

	public override writeValue(value: T[]): void {
		super.writeValue(value);
		this.panelRef?.updateSelectedOptions(value);
	}

	public override updateValue(value: T[], skipFocus = false): void {
		super.updateValue(value, skipFocus, this.keepSearchAfterSelection() ?? this.keepSearchByDefault());
		if (!skipFocus) {
			this.focusInput();
		}
	}

	updatePosition() {
		this.updatePositionFn?.();
	}

	protected override buildPanelRef(): LuMultiSelectPanelRef<T> {
		return this.panelRefFactory.buildPanelRef(this, this.overlayConfig());
	}

	protected override bindInputToPanelRefEvents(): void {
		if (!this.panelRef) {
			return;
		}

		super.bindInputToPanelRefEvents();
	}

	override enableFilterPillMode() {
		const host = this.filterPillPanelAnchorRef();
		if (host) {
			this._panelRef = this.panelRefFactory.buildAndAttachPanelRef(this, host);
		}
		super.enableFilterPillMode();
	}

	hasValue(): boolean {
		return !!this.value?.length;
	}

	override clearValue(event?: Event): void {
		event?.stopPropagation();
		const value = this.getClearedValue();
		this.onChange?.(value);
		this.value = value;
		this.focusInput$.next({ keepClue: true });
		this.panelRef?.updateSelectedOptions(value);
	}

	override ngOnDestroy() {
		super.ngOnDestroy();
		this.focusInput$.complete();
	}
}
