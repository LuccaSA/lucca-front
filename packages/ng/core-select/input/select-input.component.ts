import { OverlayConfig, OverlayContainer } from '@angular/cdk/overlay';
import {
	afterNextRender,
	ApplicationRef,
	ChangeDetectorRef,
	computed,
	Directive,
	ElementRef,
	inject,
	Injector,
	input,
	linkedSignal,
	model,
	OnDestroy,
	OnInit,
	output,
	Signal,
	signal,
	TemplateRef,
	Type,
	viewChild,
} from '@angular/core';
import { outputFromObservable, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ControlValueAccessor } from '@angular/forms';
import { injectMediaMinBreakpoint, isNotNil, luBooleanAttribute, luNullableNumberAttribute, luNumberAttribute, PortalContent, ɵeffectWithDeps } from '@lucca-front/ng/core';
import { FILTER_PILL_HOST_COMPONENT, FILTER_PILL_INPUT_COMPONENT, FilterPillInputComponent } from '@lucca-front/ng/filter-pills/core';
import { FORM_FIELD_INSTANCE, FormFieldComponent, FormFieldWidth } from '@lucca-front/ng/form-field';
import { BehaviorSubject, defer, map, of, ReplaySubject, startWith, Subject, switchMap } from 'rxjs';
import { LuSimpleSelectDefaultOptionComponent } from '../option';
import { LuSelectPanelRef } from '../panel';
import { CoreSelectAddOptionStrategy, LuOptionComparer, LuOptionContext, LuOptionGrouping, SELECT_LABEL, SELECT_LABEL_ID, SELECT_RESPONSIVE_DIALOG, SelectDataSource } from '../select.model';
import { LuCoreSelectLabel } from '../select.translate';
import { TreeNode } from './model';
import { buildOptionsFromDataSource } from './select-input.utils';
import { TreeGenerator } from './tree-generator';

export const coreSelectDefaultOptionComparer: LuOptionComparer<unknown> = (option1, option2) => JSON.stringify(option1) === JSON.stringify(option2);
export const coreSelectDefaultOptionKey: (option: unknown) => unknown = (option) => option;

@Directive({
	host: {
		'[class.colorPicker]': 'colorPicker()',
		'[class.mod-compact]': 'compact()',
		'[class.is-clearable]': 'isClearable()',
		'[class.is-selected]': 'isSelectedClass',
		'[class.is-searchFilled]': 'isSearchFilledClass',
		'[class.mod-noClueIcon]': 'isNoClueIconClass',
		'[class]': 'widthClass()',
		'(click)': 'onClickOpenPanel($event)',
		'(keydown)': 'onKeyDownNavigation($event)',
	},
})
export abstract class ALuSelectInputComponent<TOption, TValue> implements OnDestroy, OnInit, ControlValueAccessor, FilterPillInputComponent {
	public parentInput = inject(FILTER_PILL_INPUT_COMPONENT, { optional: true, skipSelf: true });
	protected changeDetectorRef = inject(ChangeDetectorRef);
	protected overlayContainerRef: HTMLElement = inject(OverlayContainer).getContainerElement();

	protected labelElement: HTMLElement | undefined = inject(SELECT_LABEL);
	protected labelId: string = inject(SELECT_LABEL_ID);
	protected formField = inject<FormFieldComponent>(FORM_FIELD_INSTANCE, { optional: true });

	protected abstract intl: Signal<LuCoreSelectLabel>;

	protected filterPillHost = inject(FILTER_PILL_HOST_COMPONENT, { optional: true });

	/**
	 * Whether the search input displays the clue through a binding. If so, the key that opens the panel
	 * becomes the clue synchronously, and the browser must not insert it a second time.
	 */
	protected readonly inputBoundToClue: boolean = false;

	protected afterCloseFn?: () => void;
	protected updatePositionFn?: () => void;

	// Signal-backed because a filter pill takes the select over *after* it has rendered, and
	// `bottomSheetMode` — which gates the trigger element itself — is computed from it.
	readonly #filterPillMode = signal(false);

	public get filterPillMode(): boolean {
		return this.#filterPillMode();
	}

	public set filterPillMode(filterPillMode: boolean) {
		this.#filterPillMode.set(filterPillMode);
	}

	public readonly ignorePresentation = input(false, { transform: luBooleanAttribute });

	/**
	 * Width of the select itself, using the same scale as the form field width
	 */
	public readonly width = input(null, { transform: luNullableNumberAttribute<FormFieldWidth> });

	protected readonly widthClass = computed(() => (this.width() ? `mod-width${this.width()}` : null));

	public selectParent$?: Subject<void>;
	public selectChildren$?: Subject<void>;

	/** Unfolds the highlighted row, for a panel whose rows can be collapsed. */
	public expandOption$?: Subject<void>;
	/** Folds the highlighted row back. */
	public collapseOption$?: Subject<void>;

	/**
	 * A row was folded or unfolded. The panel is rebuilt on every opening, so the state cannot live
	 * there: the tree generator owns it and listens here, which is also what lets an unfolded row
	 * stay unfolded when the panel is closed and opened again.
	 */
	public readonly optionExpandedChange$ = new Subject<{ option: TOption; expanded: boolean }>();

	public readonly panelClosed = output<void>();
	public readonly panelOpened = output<void>();

	public readonly highlightedOption = output<TOption>();

	// Below the `XS` breakpoint the trigger is a `<button>` rather than the text input, so this is only
	// ever focused, never read as an input.
	private readonly inputElementRef = viewChild<ElementRef<HTMLElement>>('inputElement');

	readonly disabled$ = new BehaviorSubject(false);
	readonly filterPillDisabled = toSignal(this.disabled$, { initialValue: false });

	readonly prefix = input<PortalContent | null>(null);

	readonly placeholder = input<string>();

	readonly clearableInput = input<boolean | null>(null, { transform: luBooleanAttribute, alias: 'clearable' });

	readonly isClearable = computed(() => this.clearableInput() ?? this.#defaultFilterPillClearable() ?? this.#defaultClearable);
	readonly #defaultFilterPillClearable = signal<boolean | null>(null);
	#defaultClearable = false;

	get searchable(): boolean {
		return this.clueChange$.observed;
	}

	protected readonly computedAddOptionLabel = computed(() => this.addOptionLabelInput() ?? this.intl().addOption);

	readonly addOptionLabelInput = input<PortalContent | null>(null, { alias: 'addOptionLabel' });

	get addOptionLabel(): PortalContent {
		return this.computedAddOptionLabel();
	}

	readonly addOptionStrategy = input<CoreSelectAddOptionStrategy>('never');

	protected get isSelectedClass(): boolean {
		return this.hasValue();
	}

	protected get isSearchFilledClass(): boolean {
		return (this.clue?.length ?? 0) > 0;
	}

	protected abstract hasValue(): boolean;

	public get isPanelOpen(): boolean {
		return this.isPanelOpen$.value;
	}

	readonly isPanelOpen$ = new BehaviorSubject(false);

	// TODO Might be temporary, check after merging signalize PR
	readonly panelOpenSignal = toSignal(this.isPanelOpen$);

	private readonly belowExtraSmallBreakpoint = injectMediaMinBreakpoint('XS', true);

	/** Feature flag turning the whole responsive dialog system on; off unless the app provides it. */
	private readonly responsiveDialog = inject(SELECT_RESPONSIVE_DIALOG);

	/**
	 * Below the `XS` breakpoint (640px) the panel opens as a dialog in `sheet` mode that embeds its own
	 * search input, instead of a popover anchored to the field — mirroring how filter pills move the input
	 * inside their overlay. Filter pills already provide their own overlay, so they keep their behavior.
	 *
	 * This is the single gate of the system: everything else — the button trigger, the sheet panel ref,
	 * the sheet template of the panels, the displayers — reads it, so a `false` {@link SELECT_RESPONSIVE_DIALOG}
	 * leaves the select exactly as it was at every viewport size.
	 */
	readonly bottomSheetMode = computed(() => this.responsiveDialog && (this.belowExtraSmallBreakpoint() ?? false) && !this.filterPillMode);

	/**
	 * Whether the currently open panel is a sheet, snapshotted when it opens rather than tracking
	 * `bottomSheetMode()` live: the panel's own ref (`SelectPanelSheetRef` vs `SelectPanelRef`) is
	 * chosen once at open time too, so resizing across the breakpoint while the panel stays open must
	 * not flip which surface its template renders — that surface was never actually attached as a
	 * dialog, so switching to it crashes with a missing `LuDialogRef` provider.
	 */
	readonly panelBottomSheetMode = signal(false);

	/** Field label echoed as the bottom sheet's title, snapshotted when the sheet opens. */
	readonly panelTitle = signal('');

	/** Whether that field label carries the required marker, so the sheet's title can echo it too. */
	readonly panelTitleRequired = computed(() => this.formField?.isInputRequired() ?? false);

	readonly activeDescendant$ = new BehaviorSubject('');

	protected manualOptions$ = new ReplaySubject<readonly TOption[]>(1);

	get ariaControls(): string {
		return this.overlayContainerRef.id;
	}

	readonly overlayConfig = input<OverlayConfig>({ hasBackdrop: true, backdropClass: 'cdk-overlay-transparent-backdrop' });

	readonly loadingInput = input<boolean>(false, { alias: 'loading' });

	readonly optionsInput = input<readonly TOption[] | null>(null, { alias: 'options' });

	readonly optionComparerInput = input<LuOptionComparer<TOption>>(coreSelectDefaultOptionComparer, { alias: 'optionComparer' });

	readonly optionKeyInput = input<(option: TOption) => unknown>(coreSelectDefaultOptionKey, { alias: 'optionKey' });

	readonly noClueIcon = input(false, { transform: luBooleanAttribute });

	readonly inputTabindex = input(0, { transform: luNumberAttribute });

	readonly compact = input(false, { transform: luBooleanAttribute });

	readonly colorPicker = input(false, { transform: luBooleanAttribute });

	protected get isNoClueIconClass(): boolean {
		return this.noClueIcon();
	}

	readonly options = linkedSignal(() => this.optionsInput());
	readonly loading = linkedSignal(() => this.loadingInput());
	readonly clearable = linkedSignal(() => this.clearableInput());
	readonly optionComparer = linkedSignal(() => this.optionComparerInput());
	readonly optionKey = linkedSignal(() => this.optionKeyInput());

	readonly optionTpl = model<TemplateRef<LuOptionContext<TOption>> | Type<unknown>>(LuSimpleSelectDefaultOptionComponent);
	readonly valueTpl = model<TemplateRef<LuOptionContext<TOption>> | Type<unknown> | undefined>();
	readonly panelHeaderTpl = model<TemplateRef<void> | Type<unknown> | undefined>();
	readonly panelFooterTpl = model<TemplateRef<void> | Type<unknown> | undefined>();

	readonly displayerTpl = computed(() => this.valueTpl() || this.optionTpl());

	/**
	 * Whether the search is kept after a selection when the select doesn't say otherwise. Set by the directives whose
	 * users often pick several options from the same search; only `lu-multi-select` reads it.
	 */
	readonly keepSearchByDefault = signal(false);

	readonly groupingSignal = signal<LuOptionGrouping<TOption, unknown> | undefined>(undefined);

	/**
	 * @deprecated use groupingSignal
	 */
	get grouping() {
		return this.groupingSignal();
	}
	/**
	 * @deprecated use groupingSignal
	 */
	set grouping(grouping: LuOptionGrouping<TOption, unknown> | undefined) {
		this.groupingSignal.set(grouping);
	}

	treeGenerator?: TreeGenerator<TOption, TreeNode<TOption>>;

	readonly clueChange$ = new Subject<string>();
	clueChange = outputFromObservable(this.clueChange$);
	// searchable is derived from clueChange$.observed, so internal consumers must use this stream instead:
	// subscribing to clueChange$ would make every select look searchable.
	readonly #internalClueChange$ = new Subject<string>();
	readonly nextPage$ = new Subject<void>();
	nextPage = outputFromObservable(this.nextPage$);
	readonly addOption = output<string>();

	public readonly valueSignal = signal<TValue | null>(null);
	readonly isFilterPillEmpty = computed(() => this.valueSignal() === null);
	readonly isFilterPillClearable = computed(() => this.isClearable());
	// Overridden by the selects supporting `defaultValue`; concrete so that external subclasses keep compiling
	readonly isFilterPillDefault: Signal<boolean> = signal(false);

	/**
	 * Value restored by the clear button, which only shows once the value differs from it.
	 * It isn't applied on init: initialize the form control with the same value.
	 * Clearing writes it as is in the form, so it must have the same shape as the form value: with an API select
	 * (`users`, `departments`, `apiV3`…), the whole option returned by the API, not only its id, or the pill displays it wrong.
	 * It isn't checked against the options, and matches the selected option through `optionComparer`.
	 * It isn't supported by a multi-select with `withSelectAll`, which keeps clearing to an empty selection.
	 */
	readonly defaultValue = input<NoInfer<TValue> | null>(null);

	public get value(): TValue | null {
		return this._value;
	}

	protected set value(value: TValue | null) {
		// TODO remove once migrated to signal, but there's an override
		this._value = value;
		this.valueSignal.set(value);
		this.changeDetectorRef.markForCheck();
	}

	public get inputPlaceholder(): string | null | undefined {
		return this.value ? null : this.placeholder();
	}

	public clueChanged(clue: string, skipPanelOpen = false): void {
		this.clue = clue;

		if (!skipPanelOpen && !this.isPanelOpen) {
			this.openPanel(clue);
		} else if (this.lastEmittedClue !== clue) {
			this.clueChange$.next(clue);
			this.#internalClueChange$.next(clue);
			this.lastEmittedClue = clue;
		}
	}

	protected _value: TValue | null = null;

	private getDefaultDataSource(): SelectDataSource<TOption> {
		return {
			getOptions: () => this.manualOptions$,
			paginated: false,
		};
	}

	readonly dataSource = model<SelectDataSource<TOption, unknown>>(this.getDefaultDataSource());

	readonly dataSourceOptions = toSignal(
		toObservable(this.dataSource).pipe(
			switchMap((ds) =>
				buildOptionsFromDataSource(ds, {
					nextPage$: this.nextPage$,
					clue$: this.clue$,
					isPanelOpen$: this.isPanelOpen$,
					setLoading: (v) => this.loading.set(v),
				}),
			),
		),
		{ initialValue: [] as readonly TOption[] },
	);
	clue: string | null = null;
	// This is the clue stored after we selected an option to know if we should emit an empty clue on open or not
	lastEmittedClue: string = '';
	readonly clue$ = defer(() => this.#internalClueChange$.pipe(startWith(this.clue)));

	readonly shouldDisplayAddOption = toSignal(
		toObservable(this.addOptionStrategy).pipe(
			switchMap((strategy) => {
				switch (strategy) {
					case 'always':
						return of(true);
					case 'never':
						return of(false);
					case 'if-empty-clue':
						return this.clue$.pipe(map((clue) => !clue));
					case 'if-not-empty-clue':
						return this.clue$.pipe(map((clue) => !!clue));
				}
			}),
		),
	);

	protected onChange?: (value: TValue | null) => void;
	protected onTouched?: () => void;

	public get panelRef(): LuSelectPanelRef<TOption, TValue> | undefined {
		return this._panelRef;
	}

	protected _panelRef?: LuSelectPanelRef<TOption, TValue>;

	protected readonly destroyed$ = new Subject<void>();

	private readonly injector = inject(Injector);
	private readonly appRef = inject(ApplicationRef);
	private readonly hostElementRef = inject<ElementRef<HTMLElement>>(ElementRef);

	constructor() {
		if (this.filterPillHost) {
			this.filterPillHost.registerInput(this);
		}

		ɵeffectWithDeps([this.options], (options) => {
			if (isNotNil(options)) {
				this.manualOptions$.next(options);
			}
		});

		// Rather than leaving an open panel stuck in a stale sheet/overlay style once `bottomSheetMode()`
		// no longer matches it, close it outright — the next open picks the right style for the new breakpoint.
		ɵeffectWithDeps([this.bottomSheetMode], (bottomSheetMode) => {
			if (this.isPanelOpen && bottomSheetMode !== this.panelBottomSheetMode()) {
				this.closePanel();
			}
		});

		// When options arrive asynchronously via a dataSource, dataSourceOptions changes but options doesn't.
		// We need to reposition the panel after the DOM updates in both cases.
		ɵeffectWithDeps([this.dataSourceOptions], (_options, onCleanup) => {
			if (isNotNil(this.panelRef)) {
				const ref = afterNextRender(
					() => {
						this.panelRef?.updatePosition();
						this.updatePositionFn?.();
					},
					{ injector: this.injector },
				);
				onCleanup(() => ref.destroy());
			}
		});
	}

	onClickOpenPanel($event: Event) {
		if (!this.isPanelOpen) {
			this.openPanel();
			$event.stopPropagation();
			$event.preventDefault();
		}
	}

	onKeyDownNavigation(event: Event): void {
		const $event = event as KeyboardEvent;
		switch ($event.key) {
			case 'Escape':
				if (this.isPanelOpen) {
					$event.stopPropagation();
				}
				this.panelRef?.close();
				break;
			case 'Tab':
				// A bottom sheet is modal: its focus trap cycles Tab between the sheet's own controls, so
				// tabbing must not close it the way leaving the field does on desktop.
				if (this.bottomSheetMode()) {
					break;
				}
				// If we are in a filterpill, this will close it on tab press, but we want it to not lose any
				// displayed stuff and properly close on focus exit
				this.panelRef?.close();
				break;
			case 'Enter':
				if ($event.ctrlKey || $event.shiftKey) {
					return;
				}
				if (this.isPanelOpen) {
					// Prevent form submission when selecting a value with Enter
					$event.preventDefault();
					this.renderPendingOptions();
					this.panelRef?.selectCurrentlyHighlightedValue();
				} else {
					this.panelRef?.handleKeyManagerEvent($event);
				}
				break;
			case 'ArrowRight':
			case 'ArrowLeft':
				// Folding a row with the arrow keys is what the tree pattern asks for, but this combobox
				// owns a text field: while a clue is typed they have to keep moving the caret. With no
				// clue there is no caret to move, so they fold the highlighted row instead.
				if (!this.isPanelOpen || (this.clue?.length ?? 0) > 0) {
					break;
				}
				$event.preventDefault();
				($event.key === 'ArrowRight' ? this.expandOption$ : this.collapseOption$)?.next();
				break;
			case ' ':
			case 'ArrowDown':
			case 'ArrowUp':
				// Initial space should just open the panel, not trigger a clue change
				if (!this.clue && $event.key === ' ') {
					$event.preventDefault();
				}
				if (this.isPanelOpen) {
					this.renderPendingOptions();
					this.panelRef?.handleKeyManagerEvent($event);
				} else {
					this.openPanel();
				}
				break;
			default:
				// Let the browser handle modifier chords like Ctrl/Cmd+V (paste) or Ctrl/Cmd+C (copy)
				// instead of treating the chord's letter (e.g. the "v" of Ctrl+V) as typeahead input.
				// AltGr (Ctrl+Alt on Windows) is excluded so accented/special characters still work.
				if (($event.ctrlKey || $event.metaKey) && !$event.altKey) {
					return;
				}
				// For any other key, forward it to the panel if it's open
				if (this.isPanelOpen) {
					this.panelRef?.handleKeyManagerEvent($event);
				} else if ($event.key?.length === 1) {
					if (this.inputBoundToClue) {
						$event.preventDefault();
					}
					this.openPanel($event.key);
				}
				break;
		}
	}

	/**
	 * Without zone.js, or with coalesced events, the panel just opened and the options a consumer filters from
	 * the clue just typed only render at the next change detection, which a key pressed right after can beat:
	 * it would then move through, or pick from, the previous list. Running it first lets the highlight move to
	 * the first match as it always does before the key acts.
	 */
	private renderPendingOptions(): void {
		this.appRef.tick();
	}

	registerOnChange(onChange: (value: TValue | null) => void): void {
		this.onChange = onChange;
	}

	registerOnTouched(onTouched: () => void): void {
		this.onTouched = onTouched;
	}

	setDisabledState(isDisabled: boolean): void {
		this.disabled$.next(isDisabled);
		this.changeDetectorRef.markForCheck();
	}

	ngOnDestroy(): void {
		this.closePanel();
	}

	ngOnInit(): void {
		if (this.labelElement) {
			this.labelElement.id = this.labelId;
		}
	}

	clearValue(event?: Event): void {
		if (event) {
			event.stopPropagation();
		}
		this.updateValue(this.defaultValue(), true);
		this.inputElementRef()?.nativeElement.focus();
	}

	// Re-entrancy guard: opening the panel (focus, clueChanged, overlay creation) can synchronously
	// trigger openPanel again, which used to cause a double tap.
	#isOpeningPanel = false;

	openPanel(clue: string = ''): void {
		if (this.filterPillMode || this.isPanelOpen || this.disabled$.value || this.#isOpeningPanel) {
			return;
		}

		this.#isOpeningPanel = true;
		try {
			const isSheet = this.bottomSheetMode();
			this.panelBottomSheetMode.set(isSheet);

			if (isSheet) {
				// The sheet shows the field label as its title and embeds its own search input (auto-focused by
				// `openSelectPanelSheet`); focusing the covered host input would pop the mobile keyboard on a
				// hidden field.
				this.panelTitle.set(this.resolvePanelTitle());
			} else {
				this.focusInput();
			}

			const isSearchable = this.searchable;
			this.isPanelOpen$.next(true);
			this.panelOpened.emit();

			if (isSearchable) {
				this.clueChanged(clue);
			}

			this._panelRef = this.buildPanelRef();
			this.bindInputToPanelRefEvents();
		} finally {
			this.#isOpeningPanel = false;
		}
	}

	emitAddOption(): void {
		this.addOption.emit(this.clue ?? '');
		this.panelRef?.close();
	}

	protected abstract buildPanelRef(): this['panelRef'];

	protected bindInputToPanelRefEvents(): void {
		if (!this.panelRef) {
			return;
		}

		this.panelRef.valueChanged.subscribe((value) => this.updateValue(value));
		this.panelRef.nextPage.subscribe(() => this.nextPage$.next());

		this.panelRef.activeOptionIdChanged.subscribe((optionId) => {
			this.activeDescendant$.next(optionId);
			this.changeDetectorRef.markForCheck();
		});
		this.panelRef.closed.subscribe(() => this.closePanel());
	}

	focusInput(): void {
		if (this.inputElementRef()) {
			this.inputElementRef()?.nativeElement.focus();
		}
	}

	// The bottom sheet echoes the field label as its title. Standalone selects may be wrapped in a <label>,
	// but inside a form-field the label is a separate element referenced through the control's aria-labelledby.
	private resolvePanelTitle(): string {
		if (this.labelElement) {
			return this.getLabelText(this.labelElement);
		}

		// The field points its own `aria-labelledby` at its value displayer, so only an actual `<label>`
		// counts here — otherwise a select without any label would echo its selected value as the title.
		// `aria-labelledby` can list several ids (label, hint, …), and some can be stale — e.g. leftover
		// from before the trigger was torn down and rebuilt as the breakpoint flipped between the button
		// and input variants — so every id is checked instead of trusting the first one to be the label.
		const host = this.hostElementRef.nativeElement;
		const labelledByIds = host.querySelector('[aria-labelledby]')?.getAttribute('aria-labelledby')?.split(' ') ?? [];
		const label = labelledByIds.map((id) => host.ownerDocument.getElementById(id)).find((element): element is HTMLElement => element?.tagName === 'LABEL');
		return label ? this.getLabelText(label) : '';
	}

	// Read the label text without its adornments (help tooltip, required marker, screen-reader-only copy)
	// nor, when the label wraps the select, the field's own rendered content — its selected value or the
	// placeholder standing in for it — so the title stays the plain field label.
	private getLabelText(label: HTMLElement): string {
		const clone = label.cloneNode(true) as HTMLElement;
		const selectTag = this.hostElementRef.nativeElement.tagName.toLowerCase();
		clone.querySelectorAll(`${selectTag}, [role="button"], .pr-u-mask, .formLabel-required`).forEach((node) => node.remove());
		return (clone.textContent ?? '').trim();
	}

	protected emptyClue(): void {
		if (this.clue) {
			this.clue = null;
			this.changeDetectorRef.markForCheck();
		}
	}

	public closePanel(): void {
		this.dataSource().reset?.();

		if (!this.isPanelOpen) {
			return;
		}
		this.panelClosed.emit();
		this.emptyClue();
		this.activeDescendant$.next('');
		this.changeDetectorRef.markForCheck();
		this.onTouched?.();
		if (!this.filterPillMode) {
			this.isPanelOpen$.next(false);
			this.panelRef?.close();
			this._panelRef = undefined;
			this.focusInput();
		}
		this.afterCloseFn?.();
	}

	public writeValue(value: TValue | null): void {
		this.value = value;
	}

	public updateValue(value: TValue | null, skipPanelOpen = false, noClear = false): void {
		this.value = value;
		if (!noClear) {
			this.emptyClue();
			this.clueChanged('', skipPanelOpen);
		}
		this.onChange?.(value);
		this.onTouched?.();
	}

	// Filter pill interface
	clearFilterPillValue(): void {
		this.clearValue();
	}

	registerFilterPillClosePopover(closeFn: () => void): void {
		this.afterCloseFn = closeFn;
	}

	registerFilterPillUpdatePosition(updatePositionFn: () => void): void {
		this.updatePositionFn = updatePositionFn;
	}

	enableFilterPillMode() {
		this.filterPillMode = true;
		this.#defaultFilterPillClearable.set(true);
		this._panelRef?.closed.subscribe(this.afterCloseFn);
		this.bindInputToPanelRefEvents();
	}

	onFilterPillOpened(): void {
		this.isPanelOpen$.next(true);
	}

	onFilterPillClosed(): void {
		this.isPanelOpen$.next(false);
	}
}
