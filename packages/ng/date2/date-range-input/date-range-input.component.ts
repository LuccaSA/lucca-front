import { BreakpointObserver, LayoutModule } from '@angular/cdk/layout';
import { ConnectionPositionPair } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	ElementRef,
	forwardRef,
	inject,
	Injector,
	input,
	OnInit,
	Signal,
	signal,
	viewChild,
	viewChildren,
	ViewEncapsulation,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, ControlValueAccessor, FormsModule, NG_VALIDATORS, NG_VALUE_ACCESSOR, NgControl, NgModel, ValidationErrors, Validator } from '@angular/forms';
import { LuccaIcon } from '@lucca-front/icons';
import { ButtonComponent } from '@lucca-front/ng/button';
import { ClearComponent } from '@lucca-front/ng/clear';
import { isNil, isNotNil, luBooleanAttribute, LuClass, PortalContent, PortalDirective, ɵeffectWithDeps } from '@lucca-front/ng/core';
import { FILTER_PILL_INPUT_COMPONENT, FilterPillDisplayerDirective, FilterPillInputComponent } from '@lucca-front/ng/filter-pills/core';
import { FORM_FIELD_INSTANCE, InputDirective, ɵPresentationDisplayDefaultDirective, ɵPresentationNoValueComponent } from '@lucca-front/ng/form-field';
import { IconComponent } from '@lucca-front/ng/icon';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { addMonths, addYears, endOfDecade, endOfMonth, endOfYear, isAfter, isBefore, isSameDay, parse, startOfDay, startOfDecade, startOfMonth, startOfYear, subMonths, subYears } from 'date-fns';
import { map } from 'rxjs';
import { AbstractDateComponent } from '../abstract-date-component';
import { CalendarMode } from '../calendar2/calendar-mode';
import { Calendar2Component } from '../calendar2/calendar2.component';
import { CellStatus } from '../calendar2/cell-status';
import { DateRange, DateRangeInput } from '../calendar2/date-range';
import { OpenDateRange } from '../calendar2/open-date-range';
import { compareCalendarPeriods, getDateRangeAnchor, isFocusWithinField, startOfPeriod, transformDateRangeInputToDateRange, transformDateRangeToDateRangeInput } from '../utils';
import { CalendarShortcut } from './calendar-shortcut';

let nextId = 0;

@Component({
	selector: 'lu-date-range-input',
	imports: [
		PopoverDirective,
		ButtonComponent,
		Calendar2Component,
		IconComponent,
		InputDirective,
		LayoutModule,
		PortalDirective,
		NgTemplateOutlet,
		FilterPillDisplayerDirective,
		ClearComponent,
		ɵPresentationNoValueComponent,
		ɵPresentationDisplayDefaultDirective,
		FormsModule,
	],
	templateUrl: './date-range-input.component.html',
	styleUrl: './date-range-input.component.scss',
	host: {
		class: 'dateRangeField',
		'[class.mod-filterPill]': 'isFilterPill',
		'[class.mod-auto]': 'isWidthAuto',
	},
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => DateRangeInputComponent),
			multi: true,
		},
		{
			provide: NG_VALIDATORS,
			useExisting: forwardRef(() => DateRangeInputComponent),
			multi: true,
		},
		{
			provide: FILTER_PILL_INPUT_COMPONENT,
			useExisting: forwardRef(() => DateRangeInputComponent),
		},
		LuClass,
	],
})
export class DateRangeInputComponent extends AbstractDateComponent implements OnInit, ControlValueAccessor, Validator, FilterPillInputComponent {
	public parentInput = inject(FILTER_PILL_INPUT_COMPONENT, { optional: true, skipSelf: true });
	#injector = inject(Injector);
	#elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	#ngControl: NgControl; // Initialized in ngOnInit
	#luClass = inject(LuClass);

	#formFieldRef = inject(FORM_FIELD_INSTANCE, { optional: true });

	#breakpointObserver = inject(BreakpointObserver);

	readonly hasTwoCalendars = toSignal(this.#breakpointObserver.observe('(min-width: 40em)').pipe(map((state) => state.matches)));

	idSuffix = nextId++;

	readonly startTextInputRef = viewChild<ElementRef<HTMLInputElement>>('start');
	readonly startUserTextInput = signal('ɵ');

	readonly endTextInputRef = viewChild<ElementRef<HTMLInputElement>>('end');
	readonly endUserTextInput = signal('ɵ');

	// CVA stuff
	#onChange?: (value: OpenDateRange | null) => void;

	readonly initialValue = signal<OpenDateRange | null | undefined>(undefined);
	readonly selectedRange = signal<OpenDateRange | null>(null);

	readonly dateHovered = signal<Date | null>(null);

	readonly placeholder = input<string>();

	readonly widthAuto = input(false, { transform: luBooleanAttribute });

	/**
	 * Range restored by the clear button, which only shows once the range differs from it.
	 * It isn't applied on init: the form control is expected to be initialized with it.
	 * It isn't validated either: its dates must be valid and between `min` and `max`, a warning being logged in dev mode otherwise.
	 */
	readonly defaultValue = input(null, { transform: (value: DateRange | DateRangeInput | null) => transformDateRangeInputToDateRange(value) });

	readonly label: Signal<PortalContent | undefined> = signal('');

	popoverPositions: ConnectionPositionPair[] = [
		new ConnectionPositionPair({ originX: 'start', originY: 'bottom' }, { overlayX: 'start', overlayY: 'top' }, -8, 0),
		new ConnectionPositionPair(
			{ originX: 'start', originY: 'top' },
			{
				overlayX: 'start',
				overlayY: 'bottom',
			},
			-8,
			-32,
		),
	];

	readonly inputFocused = signal(false);

	readonly panelOpen = signal(false);

	readonly editedField = signal<-1 | 0 | 1>(-1);

	readonly highlightedField = signal<-1 | 0 | 1>(-1);

	readonly shortcuts = input<readonly CalendarShortcut[]>();

	readonly autocomplete = input<AutoFill>('off');

	protected readonly currentRightDate = computed(() => {
		return this.hasTwoCalendars() ? this.getNextCalendarDate(this.currentDate()) : this.currentDate();
	});

	protected readonly currentStartDisplayDate = computed(() => {
		switch (this.mode()) {
			case 'day':
			case 'week':
				return startOfMonth(this.currentDate());
			case 'month':
				return startOfYear(this.currentDate());
			case 'year':
				return startOfDecade(this.currentDate());
		}
	});

	protected readonly currentEndDisplayDate = computed(() => {
		switch (this.mode()) {
			case 'day':
			case 'week':
				return endOfMonth(this.currentRightDate());
			case 'month':
				return endOfYear(this.currentRightDate());
			case 'year':
				return endOfDecade(this.currentRightDate());
		}
	});

	readonly calendars = viewChildren(Calendar2Component);

	combinedGetCellInfo = (date: Date, mode: CalendarMode): CellStatus => {
		const infoFromInput = this.getCellInfo()?.(date, mode);
		return {
			classes: [...(infoFromInput?.classes || [])],
			disabled: infoFromInput?.disabled || !this.isInMinMax(date, mode),
			selected: false,
			label: infoFromInput?.label,
		};
	};

	readonly calendarRanges = computed(() => {
		const selectedRange = this.selectedRange();
		if (selectedRange) {
			// The calendar handles ranges open on one side, but its public input type still requires a start date
			return [selectedRange as DateRange, ...this.ranges()];
		}
		return this.ranges();
	});

	readonly startLabel = computed(() => {
		const inputValue = this.startUserTextInput();
		if (inputValue !== 'ɵ') {
			return inputValue;
		}
		const range = this.selectedRange();
		if (range?.start && this.isValidDate(range.start)) {
			return this.getDateLabelForInput(range.start);
		}
		return '';
	});

	readonly endLabel = computed(() => {
		const inputValue = this.endUserTextInput();
		if (inputValue !== 'ɵ') {
			return inputValue;
		}
		const range = this.selectedRange();
		if (range?.end && this.isValidDate(range.end)) {
			return this.getDateLabelForInput(range.end);
		}
		return '';
	});

	readonly previousButton = viewChild<unknown, ElementRef<Element>>('previousButtonRef', { read: ElementRef });

	readonly nextButton = viewChild<unknown, ElementRef<Element>>('nextButtonRef', { read: ElementRef });

	readonly calendarDialog = viewChild<ElementRef<HTMLElement>>('calendarDialog');

	// Which calendar is currently being focused in, used for tabbable date logic
	readonly focusedCalendarIndex = signal(0);

	readonly focusedCalendar = computed(() => this.calendars()[this.focusedCalendarIndex()]);

	isFilterPill = false;

	get isWidthAuto() {
		return this.widthAuto();
	}

	readonly isFilterPillEmpty = computed(() => this.selectedRange() === null);
	readonly isFilterPillDefault = computed(() => {
		const defaultValue = this.defaultValue();
		const selectedRange = this.selectedRange();
		return isNotNil(defaultValue) && isNotNil(selectedRange) && defaultValue.start?.getTime() === selectedRange.start?.getTime() && defaultValue.end?.getTime() === selectedRange.end?.getTime();
	});

	/**
	 * The field of the missing bound when a single date is selected, null otherwise.
	 * In filter pill mode, the popover initially focuses it, so the next picked date completes the range instead of replacing the selected one
	 */
	protected readonly missingBoundField = computed<0 | 1 | null>(() => {
		const range = this.selectedRange();
		if (range?.start && !range.end) {
			return 1;
		}
		if (range?.end && !range.start) {
			return 0;
		}
		return null;
	});
	readonly isFilterPillClearable = computed(() => this.clearable() ?? this.#defaultFilterPillClearable() ?? this.#defaultClearable);
	#defaultClearable = false;
	readonly #defaultFilterPillClearable = signal<boolean | null>(null);

	filterPillPopoverCloseFn?: () => void;

	readonly filterPillDisabled = signal(false);

	get isNavigationButtonFocused(): boolean {
		return [this.previousButton()?.nativeElement, this.nextButton()?.nativeElement].includes(document.activeElement ?? undefined);
	}

	constructor() {
		super();

		effect(() => {
			const defaultValue = this.defaultValue();
			this.warnOnUnselectableDefaultDate('Date Range Input', defaultValue?.start);
			this.warnOnUnselectableDefaultDate('Date Range Input', defaultValue?.end);
		});

		if (this.#formFieldRef) {
			this.#formFieldRef.rolePresentationLabel.set(true);
			this.label = computed(() => this.#formFieldRef?.label());
		}

		effect(() => {
			this.#luClass.setState({
				'mod-day': this.mode() === 'day',
				'mod-month': this.mode() === 'month',
				'mod-year': this.mode() === 'year',
			});
		});

		ɵeffectWithDeps([this.calendarMode, this.tabbableDate], (calendarMode, tabbableDate) => {
			if (tabbableDate) {
				if (isAfter(tabbableDate, this.currentEndDisplayDate())) {
					this.focusedCalendarIndex.set(0);
					this.currentDate.set(startOfPeriod(calendarMode, tabbableDate));
				} else if (isBefore(tabbableDate, this.currentStartDisplayDate())) {
					if (this.hasTwoCalendars()) {
						this.focusedCalendarIndex.set(1);
					}
					switch (this.mode()) {
						case 'day':
							this.currentDate.set(this.hasTwoCalendars() ? subMonths(startOfPeriod(calendarMode, tabbableDate), 1) : startOfPeriod(calendarMode, tabbableDate));
							break;
						case 'month':
							this.currentDate.set(this.hasTwoCalendars() ? subYears(startOfPeriod(calendarMode, tabbableDate), 1) : startOfPeriod(calendarMode, tabbableDate));
							break;
						case 'year':
							this.currentDate.set(this.hasTwoCalendars() ? subYears(startOfPeriod(calendarMode, tabbableDate), 10) : startOfPeriod(calendarMode, tabbableDate));
							break;
					}
				} else if (this.hasTwoCalendars()) {
					if (this.focusedCalendarIndex() === 1 && isBefore(tabbableDate, this.currentRightDate())) {
						this.focusedCalendarIndex.set(0);
					} else if (this.focusedCalendarIndex() === 0 && (isAfter(tabbableDate, this.currentRightDate()) || isSameDay(tabbableDate, this.currentRightDate()))) {
						this.focusedCalendarIndex.set(1);
					}
				}
			}
			if (!this.isNavigationButtonFocused && !this.inputFocused()) {
				this.focusedCalendar()?.blurTabbableDate();
				afterNextRender(
					() => {
						this.focusedCalendar()?.focusTabbableDate();
					},
					{ injector: this.#injector },
				);
			}
		});
	}

	ngOnInit() {
		this.#ngControl = this.#injector.get(NgControl);
	}

	getNextCalendarDate(date: Date): Date {
		switch (this.mode()) {
			case 'day':
			case 'week':
				return startOfMonth(addMonths(date, 1));
			case 'month':
				return startOfYear(addYears(date, 1));
			case 'year':
				return startOfDecade(addYears(date, 10));
		}
	}

	popoverClosed(): void {
		this.panelOpen.set(false);
		this.panelClosed.emit();
		if (this.editedField() === 1) {
			this.endTextInputRef()?.nativeElement.focus();
		} else if (this.editedField() === 0) {
			this.startTextInputRef()?.nativeElement.focus();
		}
		// Closing the calendar ends the interaction with it, even though the focus is given back to an input.
		// Deferred, as picking a date closes the calendar before the value is emitted
		afterNextRender(() => this.onTouched?.(), { injector: this.#injector });
	}

	inputBlur(event: FocusEvent): void {
		this.inputFocused.set(false);
		this.startUserTextInput.set('ɵ');
		this.endUserTextInput.set('ɵ');
		this.highlightedField.set(-1);
		this.fixOrderIfNeeded();
		this.markAsTouchedIfFocusLeft(event);
	}

	/**
	 * The control is touched once the focus leaves both inputs and the calendar.
	 * When the newly focused element is unknown (e.g. Safari does not focus clicked buttons) and the calendar is open,
	 * the calendar closing takes over.
	 */
	markAsTouchedIfFocusLeft(event: FocusEvent): void {
		const focusedElement = event.relatedTarget;
		if (focusedElement instanceof Node ? !isFocusWithinField(focusedElement, this.#elementRef.nativeElement, this.calendarDialog()?.nativeElement) : !this.panelOpen()) {
			this.onTouched?.();
		}
	}

	fixOrderIfNeeded(): void {
		const range = this.selectedRange();
		if (range?.start && range.end && isAfter(range.start, range.end)) {
			const swappedRange = {
				...range,
				end: range.start,
				start: range.end,
			};
			this.selectedRange.set(swappedRange);
			this.#onChange?.(swappedRange);
		}
	}

	tabbableDateChange(date: Date | null, calendarIndex: number) {
		if (calendarIndex == this.focusedCalendarIndex()) {
			this.tabbableDate.set(date);
		}
	}

	openPopover(ref: PopoverDirective, propertyToFocus?: 'start' | 'end', focusTabbableDate = false): void {
		if (this.isFilterPill) {
			return;
		}
		if (!ref.opened()) {
			ref.openPopover(true, true);
		}
		// Once popover is opened, aka in the next CD cycle, focus current tabbable date
		afterNextRender(
			() => {
				this.focusedCalendarIndex.set(0);
				const selectedRange = this.selectedRange();
				if (propertyToFocus && selectedRange && selectedRange[propertyToFocus]) {
					// Specific case: if range is on a single month, focus on it on left calendar
					// Same goes for focus on start date, we want it on left panel
					if (propertyToFocus === 'start' || (selectedRange.start && selectedRange.end && compareCalendarPeriods(this.mode(), selectedRange.start, selectedRange.end))) {
						this.currentDate.set(selectedRange[propertyToFocus]);
						this.tabbableDate.set(selectedRange[propertyToFocus]);
					} else {
						// Compute the date to use for proper focus on left panel, minus one calendar on focus date basically
						const leftPanelFocus = selectedRange.end;
						if (leftPanelFocus) {
							this.currentDate.set(leftPanelFocus);
							this.tabbableDate.set(leftPanelFocus);
						}
					}
				}
				if (focusTabbableDate) {
					this.focusedCalendar()?.focusTabbableDate();
				}
			},
			{ injector: this.#injector },
		);
	}

	dateClicked(date: Date, popoverRef: PopoverDirective): void {
		const selectedRange = this.selectedRange();
		// The clicked date always fills the field being edited, so picking a date while the end
		// field is focused builds a range without start date
		const isEditingEnd = this.editedField() === 1;
		// The user picked the end date first and is now picking the start date
		const isCompletingFromEnd = !isEditingEnd && !!selectedRange?.end && !selectedRange.start;
		let newRange: OpenDateRange;

		if (isEditingEnd) {
			// If end is before start, invert them
			newRange =
				selectedRange?.start && isBefore(date, selectedRange.start)
					? { ...selectedRange, scope: this.mode(), start: date, end: selectedRange.start }
					: { ...selectedRange, scope: this.mode(), end: date };
		} else if (isCompletingFromEnd && selectedRange?.end) {
			// If start is after end, invert them, the same way as when the start date is picked first
			newRange = isAfter(date, selectedRange.end) ? { ...selectedRange, scope: this.mode(), start: selectedRange.end, end: date } : { ...selectedRange, scope: this.mode(), start: date };
		} else {
			// If start is after end, start a new range from it
			newRange = selectedRange?.end && isAfter(date, selectedRange.end) ? { scope: this.mode(), start: date } : { ...selectedRange, scope: this.mode(), start: date };
		}

		this.selectedRange.set(newRange);

		if ((isEditingEnd && newRange.start) || isCompletingFromEnd) {
			// Both bounds are set, the user is done picking
			popoverRef?.close();
			this.filterPillPopoverCloseFn?.();
			(isEditingEnd ? this.endTextInputRef() : this.startTextInputRef())?.nativeElement.focus();
			this.editedField.set(-1);
			this.dateHovered.set(null);
		} else {
			// Move on to the bound that is still missing
			this.editedField.set(isEditingEnd ? 0 : 1);
			this.highlightedField.set(isEditingEnd ? 0 : 1);
		}

		this.#onChange?.(newRange);
	}

	arrowDown(popoverRef: PopoverDirective, fieldToFocus: 'start' | 'end'): void {
		this.openPopover(popoverRef, fieldToFocus, true);
		if (this.isFilterPill) {
			this.focusedCalendar()?.focusTabbableDate();
		} else if (this.editedField() === -1) {
			this.editedField.set(fieldToFocus === 'start' ? 0 : 1);
		}
	}

	validate(control: AbstractControl<DateRange | DateRangeInput | null>): ValidationErrors | null {
		if (!control.value) {
			return null;
		}
		const dateRange = transformDateRangeInputToDateRange(control.value);

		return this.isValidDate(dateRange?.start) ? null : { date: true };
	}

	writeValue(dateRange: DateRange | DateRangeInput | null): void {
		if (this.#ngControl instanceof NgModel && isNil(this.#onChange)) {
			// avoid phantom call for ngModel
			// https://github.com/angular/angular/issues/14988#issuecomment-1310420293
			return;
		}
		const _dateRange = transformDateRangeInputToDateRange(dateRange);

		if (isNil(this.initialValue())) {
			this.selectedRange.set(this.clearBehavior() === 'reset' ? (this.initialValue() ?? null) : _dateRange);
		}

		if (isNotNil(dateRange)) {
			this.selectedRange.set(_dateRange);
			const calendarAnchor = getDateRangeAnchor(_dateRange) ?? new Date();
			this.currentDate.set(startOfDay(calendarAnchor));
		}
	}

	registerOnChange(fn: (value: DateRange | DateRangeInput | null) => void): void {
		this.#onChange = (dateRange: OpenDateRange | null) => {
			const value = dateRange && this.inDateISOFormat() ? transformDateRangeToDateRangeInput(dateRange) : dateRange;
			// The emitted range can be open on one side, but the public type still requires a start date
			fn(value as DateRange | DateRangeInput | null);
		};
	}

	override setDisabledState(isDisabled: boolean) {
		this.filterPillDisabled.set(isDisabled);
		super.setDisabledState?.(isDisabled);
	}

	clear() {
		const newValue = this.defaultValue() ?? (this.clearBehavior() === 'reset' ? (this.initialValue() ?? null) : null);
		this.selectedRange.set(newValue);
		this.#onChange?.(this.selectedRange());
		this.onTouched?.();
		this.startTextInputRef()?.nativeElement.focus();
	}

	currentDateChangeFromCalendar(date: Date): void {
		this.tabbableDate.set(date);
		this.currentDate.set(date);
	}

	getDateLabelForInput(date: Date): string {
		if (!date?.getTime()) {
			return '';
		}
		switch (this.mode()) {
			case 'day':
				return this.intlDateTimeFormat.format(date);
			case 'week':
				// TODO
				return date.toString();
			case 'month':
				return this.intlDateTimeFormatMonth.format(date);
			case 'year':
				return this.intlDateTimeFormatYear.format(date);
		}
	}

	selectShortcut(shortcut: CalendarShortcut, popover: PopoverDirective): void {
		this.selectedRange.set(shortcut.range);
		this.#onChange?.(this.selectedRange());
		popover?.close();
		this.filterPillPopoverCloseFn?.();
	}

	registerFilterPillClosePopover(closeFn: () => void): void {
		this.filterPillPopoverCloseFn = closeFn;
	}

	enableFilterPillMode(): void {
		this.isFilterPill = true;
		this.#defaultFilterPillClearable.set(true);
	}

	clearFilterPillValue(): void {
		this.clear();
	}

	getDefaultFilterPillIcon(): LuccaIcon {
		return 'calendarPlanning';
	}

	textInputChange(inputValue: string, rangeProperty: 'start' | 'end'): void {
		switch (rangeProperty) {
			case 'start':
				this.startUserTextInput.set(inputValue);
				break;
			case 'end':
				this.endUserTextInput.set(inputValue);
				break;
		}
		let currentRange: OpenDateRange = this.selectedRange() || {};
		if (inputValue?.length > 0) {
			const parsed = parse(inputValue, this.dateFormatWithMode(), startOfDay(new Date()));
			if (parsed.getFullYear() > 999) {
				currentRange = {
					...currentRange,
					scope: this.mode(),
					[rangeProperty]: parsed,
				};
				this.currentDate.set(startOfDay(parsed));
				this.tabbableDate.set(startOfDay(parsed));
			} else if (this.isValidDate(parsed)) {
				currentRange = {
					...currentRange,
					scope: this.mode(),
					[rangeProperty]: parsed,
				};
			}
		} else if (inputValue !== null) {
			currentRange = {
				...currentRange,
				scope: this.mode(),
				[rangeProperty]: undefined,
			};
		}
		if (!currentRange.start && !currentRange.end) {
			this.selectedRange.set(null);
		} else {
			this.selectedRange.set(currentRange);
		}
		this.#onChange?.(this.selectedRange());
	}
}
