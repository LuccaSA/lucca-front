import { CommonModule } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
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
	untracked,
	viewChild,
	ViewContainerRef,
	ViewEncapsulation,
} from '@angular/core';
import { ClearComponent } from '@lucca-front/ng/clear';
import { getIntlPluralLabel, intlInputOptions, LOCALE_PLURAL_RULES, luBooleanAttribute, luNumberAttribute, LuPluralForms } from '@lucca-front/ng/core';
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
export class LuMultiSelectInputComponent<T> extends ALuSelectInputComponent<T, T[]> implements OnDestroy, OnInit {
	readonly intl = input(...intlInputOptions(LU_CORE_SELECT_TRANSLATIONS, LU_MULTI_SELECT_TRANSLATIONS));

	showColon: false;

	readonly valuesTpl = model<TemplateRef<LuOptionContext<T[]>> | Type<unknown>>(LuMultiSelectDefaultDisplayerComponent);

	readonly maxValuesShown = input(500, { transform: luNumberAttribute });

	readonly keepSearchAfterSelection = input(false, { transform: luBooleanAttribute });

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

	constructor() {
		super();

		effect(() => {
			const selectedOptions = this.selectedOptions();
			untracked(() => this.panelRef?.updateSelectedOptions(selectedOptions));
		});
	}

	public get filterPillClass() {
		return this.filterPillMode;
	}

	// eslint-disable-next-line @angular-eslint/prefer-signals
	public selectedOptions: Signal<T[]> = computed(() => this.value() ?? []);

	readonly hideCombobox = computed(() => this.selectedOptions().length > 1);

	readonly filterPillPanelAnchorRef = viewChild('filterPillPanelAnchor', { read: ViewContainerRef });

	// eslint-disable-next-line @angular-eslint/prefer-signals
	override isFilterPillEmpty = computed(() => this.selectedOptions().length === 0);

	// Not readonly: `withSelectAll` replaces it, the default value not being supported in that mode
	override isFilterPillDefault: Signal<boolean> = computed(() => {
		const defaultValue = this.defaultValue();
		const value = this.value();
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
	public valueLength = computed(() => this.selectedOptions().length);
	// eslint-disable-next-line @angular-eslint/prefer-signals
	public useSingleOptionDisplayer: Signal<boolean> = signal(true);
	public singleOptionForDisplay: Signal<T | undefined> = computed(() => this.selectedOptions()[0]);

	#listFormat = new Intl.ListFormat(inject(LOCALE_ID));

	protected readonly presentationSeparators = computed(() => listSeparators(this.#listFormat, this.selectedOptions().length));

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

	public override updateValue(value: T[], skipFocus = false): void {
		super.updateValue(value, skipFocus, this.keepSearchAfterSelection());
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
		return this.selectedOptions().length > 0;
	}

	override clearValue(event?: Event): void {
		event?.stopPropagation();
		const value = this.getClearedValue();
		// setValue, not value.set: withSelectAll swaps it to keep the LuMultiSelection shape
		this.setValue(value);
		this.touch.emit();
		this.focusInput$.next({ keepClue: true });
		this.panelRef?.updateSelectedOptions(value);
	}

	override ngOnDestroy() {
		super.ngOnDestroy();
		this.focusInput$.complete();
	}
}
