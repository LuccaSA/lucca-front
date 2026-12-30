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
	signal,
	untracked,
	viewChild,
	ViewEncapsulation,
} from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, NgControl, NgModel, Validator } from '@angular/forms';
import { LuccaIcon } from '@lucca-front/icons';
import { ButtonComponent } from '@lucca-front/ng/button';
import { ClearComponent } from '@lucca-front/ng/clear';
import { isNil, isNotNil, luBooleanAttribute, LuClass, ɵeffectWithDeps } from '@lucca-front/ng/core';
import { FILTER_PILL_INPUT_COMPONENT, FilterPillDisplayerDirective, FilterPillInputComponent } from '@lucca-front/ng/filter-pills/core';
import { InputDirective, PresentationDisplayDirective } from '@lucca-front/ng/form-field';
import { IconComponent } from '@lucca-front/ng/icon';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { addDays, getWeek, parse, setDay, setWeek, startOfDay, startOfWeek } from 'date-fns';
import { AbstractDateComponent } from '../abstract-date-component';
import { CalendarMode } from '../calendar2/calendar-mode';
import { Calendar2Component } from '../calendar2/calendar2.component';
import { CellStatus } from '../calendar2/cell-status';
import { humanizeDate } from '../date-format';
import { comparePeriods, isFocusWithinField, startOfPeriod, transformDateInputToDate, transformDateToDateISO } from '../utils';

export type DateInputValidatorErrorType = {
	min: true;
	max: true;
	date: true;
};

@Component({
	selector: 'lu-date-input',
	imports: [PopoverDirective, ButtonComponent, Calendar2Component, IconComponent, InputDirective, NgTemplateOutlet, FilterPillDisplayerDirective, ClearComponent, PresentationDisplayDirective],
	templateUrl: './date-input.component.html',
	styleUrl: './date-input.component.scss',
	host: {
		class: 'dateField',
		'[class.mod-filterPill]': 'isFilterPill',
		'[class.mod-auto]': 'isWidthAuto',
	},
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => DateInputComponent),
			multi: true,
		},
		{
			provide: NG_VALIDATORS,
			useExisting: forwardRef(() => DateInputComponent),
			multi: true,
		},
		{
			provide: FILTER_PILL_INPUT_COMPONENT,
			useExisting: forwardRef(() => DateInputComponent),
		},
		LuClass,
	],
})
export class DateInputComponent extends AbstractDateComponent implements OnInit, ControlValueAccessor, Validator, FilterPillInputComponent {
	public parentInput = inject(FILTER_PILL_INPUT_COMPONENT, { optional: true, skipSelf: true });
	#injector = inject(Injector);
	#elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	ngControl: NgControl; // Initialized in ngOnInit
	weekParsingRegexp = /(\d{1,2})\D*(\d{4})?/;

	// CVA stuff
	#onChange?: (value: Date | null) => void;

	#luClass = inject(LuClass);

	readonly autocomplete = input<AutoFill>('off');

	readonly placeholder = input<string>();

	readonly disableOverflow = input(false, { transform: luBooleanAttribute });
	readonly hideOverflow = input(false, { transform: luBooleanAttribute });
	readonly widthAuto = input(false, { transform: luBooleanAttribute });

	readonly humanized = input(false, { transform: luBooleanAttribute });

	/**
	 * Value restored by the clear button, which only shows once the value differs from it.
	 * It isn't applied on init: the form control is expected to be initialized with it.
	 * It isn't validated either: it must be a valid date between `min` and `max`, a warning being logged in dev mode otherwise.
	 */
	readonly defaultValue = input(null, { transform: transformDateInputToDate });

	readonly filterPillDisabled = signal(false);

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

	readonly selectedDate = signal<Date | null>(null);

	readonly initialValue = signal<Date | null | undefined>(undefined);
	readonly dateFromWriteValue = signal<Date | null>(null);

	readonly calendar = viewChild(Calendar2Component);

	readonly inputRef = viewChild<ElementRef<HTMLInputElement>>('date');

	readonly formattedValue = computed(() => {
		const textInput = this.userTextInput();
		if (textInput !== 'ɵ') {
			const parsedInput = this.parseValue(textInput);
			if (this.isValidDate(parsedInput) && this.inputFocused()) {
				return textInput;
			}
		}
		const selectedDate = this.selectedDate();
		if (selectedDate && this.isValidDate(selectedDate)) {
			let formatter: Intl.DateTimeFormat;
			switch (this.mode()) {
				case 'day':
					formatter = this.intlDateTimeFormat;
					break;
				case 'week':
					return `${this.intl().weekPrefix}${getWeek(selectedDate, this.weekOptions)}/${selectedDate.getFullYear()}`;
				case 'month':
					formatter = this.intlDateTimeFormatMonth;
					break;
				case 'year':
					formatter = this.intlDateTimeFormatYear;
					break;
			}
			return formatter.format(selectedDate);
		}
		// If we are initializing the component, we don't want to display the value
		if (textInput === 'ɵ') {
			return '';
		}
		return textInput;
	});

	readonly displayValue = computed(() => {
		const selectedDate = this.selectedDate();
		if (this.humanized() && !this.inputFocused() && !this.panelOpen() && this.isValidDate(selectedDate)) {
			const humanizedDate = humanizeDate(this.locale, selectedDate, this.mode());
			if (humanizedDate) {
				return humanizedDate;
			}
		}
		return this.formattedValue();
	});

	// We need to use a "magic key" here to avoid sending a null value change on initialization
	readonly userTextInput = signal<string>('ɵ');

	// Last text parsed into selectedDate, to tell on blur whether the effect has seen the last keystroke
	#appliedTextInput = 'ɵ';

	combinedGetCellInfo = (date: Date, mode: CalendarMode): CellStatus => {
		const infoFromInput = this.getCellInfo()?.(date, mode);
		const selectedDate = this.selectedDate();
		return {
			classes: [...(infoFromInput?.classes || [])],
			disabled: infoFromInput?.disabled || !this.isInMinMax(date, mode),
			selected: isNotNil(selectedDate) && this.calendarMode() === mode && comparePeriods(mode, date, selectedDate, this.weekOptions),
			label: infoFromInput?.label,
		};
	};

	readonly previousButton = viewChild<unknown, ElementRef<Element>>('previousButtonRef', { read: ElementRef });

	readonly nextButton = viewChild<unknown, ElementRef<Element>>('nextButtonRef', { read: ElementRef });

	readonly calendarDialog = viewChild<ElementRef<HTMLElement>>('calendarDialog');

	isFilterPill = false;

	get isWidthAuto() {
		return this.widthAuto();
	}

	readonly isFilterPillEmpty = computed(() => !this.selectedDate());
	readonly isFilterPillClearable = computed(() => this.clearable() ?? this.#defaultFilterPillClearable() ?? this.#defaultClearable);
	readonly isFilterPillDefault = computed(() => {
		const defaultValue = this.#normalizedDefaultValue();
		const selectedDate = this.selectedDate();
		return isNotNil(defaultValue) && isNotNil(selectedDate) && defaultValue.getTime() === selectedDate.getTime();
	});
	readonly #normalizedDefaultValue = computed(() => {
		const defaultValue = this.defaultValue();
		return isNotNil(defaultValue) ? this.#normalizeDate(defaultValue) : null;
	});
	#defaultClearable = false;
	readonly #defaultFilterPillClearable = signal<boolean | null>(null);

	filterPillPopoverCloseFn?: () => void;

	get isNavigationButtonFocused(): boolean {
		return [this.previousButton()?.nativeElement, this.nextButton()?.nativeElement].includes(document.activeElement || undefined);
	}

	constructor() {
		super();

		effect(() => this.warnOnUnselectableDefaultDate('Date Input', this.defaultValue()));

		effect(() => {
			const nativeElement = this.inputRef()?.nativeElement;
			if (nativeElement) {
				const cursorPositionBefore = nativeElement.selectionStart ?? 0;
				const displayValue = this.displayValue();
				nativeElement.value = this.displayValue();
				if (displayValue.endsWith(this.separator)) {
					nativeElement.setSelectionRange(cursorPositionBefore + 1, cursorPositionBefore + 1);
				} else {
					nativeElement.setSelectionRange(cursorPositionBefore, cursorPositionBefore);
				}
			}
		});

		effect(() => {
			const inputValue = this.userTextInput();
			// If we are initializing the component, we don't want to parse the value
			if (inputValue === 'ɵ') {
				return;
			}
			this.#applyTextInput(inputValue);
		});

		effect(() => this.#emitSelectedDate());

		effect(() => {
			this.#luClass.setState({
				'mod-day': this.mode() === 'day',
				'mod-week': this.mode() === 'week',
				'mod-month': this.mode() === 'month',
				'mod-year': this.mode() === 'year',
			});
		});

		ɵeffectWithDeps([this.calendarMode, this.tabbableDate], (calendarMode, tabbableDate) => {
			if (tabbableDate && !comparePeriods(calendarMode, tabbableDate, this.currentDate(), this.weekOptions)) {
				this.currentDate.set(startOfPeriod(calendarMode, tabbableDate));
			}
			if (!this.isNavigationButtonFocused && !this.inputFocused()) {
				this.calendar()?.blurTabbableDate();
				afterNextRender(
					() => {
						this.calendar()?.focusTabbableDate();
					},
					{ injector: this.#injector },
				);
			}
		});
	}

	parseValue(inputValue: string): Date | null {
		if (this.mode() === 'week') {
			let parsed: Date | null = startOfDay(new Date());
			const regexpResult = this.weekParsingRegexp.exec(inputValue);
			if (regexpResult) {
				// If we have a year, use it, otherwise use current year
				if (regexpResult[2]) {
					parsed.setFullYear(+regexpResult[2]);
				}
				parsed = setWeek(parsed, +regexpResult[1], this.weekOptions);
				parsed = setDay(parsed, 3);
				return parsed;
			} else {
				return null;
			}
		} else {
			try {
				return parse(inputValue, this.dateFormatWithMode(), startOfDay(new Date()));
			} catch {
				/* not a correct date */
				return null;
			}
		}
	}

	#applyTextInput(inputValue: string): void {
		this.#appliedTextInput = inputValue;
		if (inputValue.length > 0) {
			const parsed: Date | null = this.parseValue(inputValue);
			if (parsed instanceof Date && parsed.getFullYear() > 999) {
				const normalized = this.#normalizeDate(parsed);
				this.selectedDate.set(normalized);
				this.currentDate.set(normalized);
				this.tabbableDate.set(normalized);
			} else if (!this.isFilterPill) {
				this.selectedDate.set(parsed);
			}
		} else {
			this.selectedDate.set(null);
		}
	}

	#emitSelectedDate(): void {
		if (!this.#safeCompareDate(untracked(this.dateFromWriteValue), this.selectedDate())) {
			this.#onChange?.(this.selectedDate());
			this.dateFromWriteValue.set(this.selectedDate());
		}
	}

	ngOnInit() {
		this.ngControl = this.#injector.get(NgControl);
	}

	// The value is a Date in every mode, but two dates are "the same value" only if they belong
	// to the same period for the current mode (same week in week mode, same day in day mode, etc.)
	#safeCompareDate(a: Date | null, b: Date | null): boolean {
		return a === b || (!!a && !!b && comparePeriods(this.mode(), a, b, this.weekOptions));
	}

	// The emitted value is always the start of the period matching the current mode:
	// start of day, or start of week in week mode.
	#normalizeDate(date: Date): Date {
		return this.mode() === 'week' ? addDays(startOfWeek(date, this.weekOptions), 3) : startOfDay(date);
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
		return 'calendarDate';
	}

	openPopover(ref: PopoverDirective): void {
		if (!this.isFilterPill) {
			ref.openPopover(true, true);
			// Once popover is opened, aka in the next CD cycle, focus current tabbable date
			afterNextRender(
				() => {
					this.calendar()?.focusTabbableDate();
				},
				{ injector: this.#injector },
			);
		}
	}

	arrowDown(popoverRef: PopoverDirective) {
		if (this.isFilterPill) {
			this.calendar()?.focusTabbableDate();
		} else {
			if (popoverRef.opened()) {
				this.calendar()?.focusTabbableDate();
			} else {
				this.openPopover(popoverRef);
			}
		}
	}

	spaceDown(event: Event, popoverRef: PopoverDirective) {
		if (this.userTextInput()?.length === 0) {
			event.preventDefault();
			this.openPopover(popoverRef);
		}
	}

	validate(control: AbstractControl<Date | string | null>): Partial<DateInputValidatorErrorType> | null {
		// null is not an error but means we'll skip everything else, we'll let the presence of a
		// Validators.required (or not) decide if it's an error.
		if (isNil(control.value)) {
			return null;
		}
		const date = transformDateInputToDate(control.value);
		// try to parse the display value cause formControl.value is undefined if date is not parsable
		try {
			parse(this.formattedValue(), this.dateFormatWithMode(), startOfDay(new Date()));
		} catch {
			/* not a correct date */
			return { date: true };
		}
		// Check date validity
		if (!this.isValidDate(date)) {
			return { date: true };
		}
		// Check min and max
		if (this.min() && !this.isAfterMin(date, this.mode())) {
			return { min: true };
		} else if (this.max() && !this.isBeforeMax(date, this.mode())) {
			return { max: true };
		}
		// Everything is valid
		return null;
	}

	writeValue(date: Date | string | null): void {
		if (this.ngControl instanceof NgModel && isNil(this.#onChange)) {
			// avoid phantom call for ngModel
			// https://github.com/angular/angular/issues/14988#issuecomment-1310420293
			return;
		}

		// A written value supersedes the text typed before it, even if not parsed yet
		this.#appliedTextInput = untracked(this.userTextInput);

		const _date = transformDateInputToDate(date);
		const normalized = isNotNil(_date) ? this.#normalizeDate(_date) : null;

		if (this.initialValue() === undefined) {
			this.initialValue.set(normalized);
		}

		if (isNotNil(date) && isNotNil(normalized)) {
			this.dateFromWriteValue.set(normalized);
			this.selectedDate.set(normalized);
			this.currentDate.set(normalized);
			this.tabbableDate.set(normalized);
		} else {
			this.reset();
		}
	}

	registerOnChange(fn: (value: Date | string | null) => void): void {
		this.#onChange = (date: Date | null) => {
			fn(date && this.inDateISOFormat() && this.isValidDate(date) ? transformDateToDateISO(date) : date);
		};
	}

	override setDisabledState(isDisabled: boolean) {
		this.filterPillDisabled.set(isDisabled);
		super.setDisabledState?.(isDisabled);
	}

	reset(): Date | null {
		return this.#setSelectedDate(this.clearBehavior() === 'reset' ? (this.initialValue() ?? null) : null);
	}

	clear() {
		const defaultValue = this.#normalizedDefaultValue();
		const newValue = isNotNil(defaultValue) ? this.#setSelectedDate(defaultValue) : this.reset();
		this.#onChange?.(newValue);
		this.onTouched?.();
	}

	#setSelectedDate(date: Date | null): Date | null {
		this.dateFromWriteValue.set(date);
		this.selectedDate.set(date);
		return date;
	}

	currentDateChangeFromCalendar(date: Date): void {
		// Zooming in shows a period from its start, which can be before min: cells before min are disabled and take no focus
		const min = this.min();
		this.tabbableDate.set(min && date < min ? min : date);
		this.currentDate.set(date);
	}

	dateClicked(date: Date, popoverRef: PopoverDirective): void {
		const normalized = this.#normalizeDate(date);
		this.selectedDate.set(normalized);
		this.currentDate.set(normalized);
		this.tabbableDate.set(normalized);
		if (!this.isFilterPill) {
			popoverRef.close();
			this.inputRef()?.nativeElement.focus();
		}
		this.filterPillPopoverCloseFn?.();
	}

	inputBlurred(event: FocusEvent): void {
		// Without zone.js, effects only run at the next tick: the focus can leave before they parse the last keystroke,
		// which the reset below would then discard. Parse and emit it now, before the control is marked as touched.
		const textInput = this.userTextInput();
		if (textInput !== 'ɵ' && textInput !== this.#appliedTextInput) {
			this.#applyTextInput(textInput);
			this.#emitSelectedDate();
		}
		this.#appliedTextInput = 'ɵ';
		this.inputFocused.set(false);
		this.userTextInput.set('ɵ');
		this.markAsTouchedIfFocusLeft(event);
	}

	popoverClosed(): void {
		this.panelOpen.set(false);
		this.panelClosed.emit();
		// Closing the calendar ends the interaction with it. Deferred, as picking a date closes the calendar before the value is emitted
		afterNextRender(() => this.onTouched?.(), { injector: this.#injector });
	}

	/**
	 * The control is touched once the focus leaves both the input and the calendar.
	 * When the newly focused element is unknown (e.g. Safari does not focus clicked buttons) and the calendar is open,
	 * the calendar closing takes over.
	 */
	markAsTouchedIfFocusLeft(event: FocusEvent): void {
		const focusedElement = event.relatedTarget;
		if (focusedElement instanceof Node ? !isFocusWithinField(focusedElement, this.#elementRef.nativeElement, this.calendarDialog()?.nativeElement) : !this.panelOpen()) {
			this.onTouched?.();
		}
	}
}
