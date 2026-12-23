import { ConnectionPositionPair } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, forwardRef, inject, input, LOCALE_ID, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ButtonComponent, ButtonSize } from '@lucca-front/ng/button';
import { intlInputOptions, luBooleanAttribute } from '@lucca-front/ng/core';
import { IconComponent } from '@lucca-front/ng/icon';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { WeekOptions } from 'date-fns';
import { WEEK_INFO } from '../calendar.token';
import { CalendarMode } from '../calendar2/calendar-mode';
import { CellStatus } from '../calendar2/cell-status';
import { humanizeDate } from '../date-format';
import { DateInputComponent } from '../date-input/date-input.component';
import { LU_DATE2_TRANSLATIONS } from '../date2.translate';
import { DATE_FORMAT, DateFormat } from '../date2.type';
import { getJSFirstDayOfWeek, isAfterMin, isBeforeMax, normalizeDate, transformDateInputToDate, transformDateToDateISO } from '../utils';
import { DateButtonInputDirective } from './date-button-input.directive';

@Component({
	selector: 'lu-date-button',
	imports: [ButtonComponent, DateButtonInputDirective, DateInputComponent, FormsModule, IconComponent, PopoverDirective],
	templateUrl: './date-button.component.html',
	styleUrl: './date-button.component.scss',
	host: {
		class: 'button-group',
	},
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => DateButtonComponent),
			multi: true,
		},
	],
})
export class DateButtonComponent implements ControlValueAccessor {
	#locale = inject(LOCALE_ID);
	#weekOptions: WeekOptions = { weekStartsOn: getJSFirstDayOfWeek(inject(WEEK_INFO)) };

	protected readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

	/** Overrides the texts of the DateButton. */
	readonly intl = input(...intlInputOptions(LU_DATE2_TRANSLATIONS));

	/** Changes the size of the DateButton. */
	readonly size = input<ButtonSize>();

	/** Changes the period picked in the calendar: a day, a week, a month or a year. */
	readonly mode = input<CalendarMode>('day');

	/** Changes the format of the value: a `Date`, or a `yyyy-MM-dd` string. */
	readonly format = input<DateFormat>(DATE_FORMAT.DATE);

	/** First date that can be picked. */
	readonly min = input(null, { transform: transformDateInputToDate });

	/** Last date that can be picked. */
	readonly max = input(null, { transform: transformDateInputToDate });

	/** Customizes each cell of the calendar: classes, label, disabled state. */
	readonly getCellInfo = input<((day: Date, mode: CalendarMode) => CellStatus) | null>(null);

	/** Removes the gray style of the weekend days. */
	readonly hideWeekend = input(false, { transform: luBooleanAttribute });

	protected readonly popoverRef = viewChild.required(PopoverDirective);

	protected readonly popoverPositions: ConnectionPositionPair[] = [
		new ConnectionPositionPair({ originX: 'start', originY: 'bottom' }, { overlayX: 'start', overlayY: 'top' }),
		new ConnectionPositionPair({ originX: 'start', originY: 'top' }, { overlayX: 'start', overlayY: 'bottom' }),
		new ConnectionPositionPair({ originX: 'end', originY: 'bottom' }, { overlayX: 'end', overlayY: 'top' }),
		new ConnectionPositionPair({ originX: 'end', originY: 'top' }, { overlayX: 'end', overlayY: 'bottom' }),
	];

	protected readonly todayLabel = humanizeDate(this.#locale, new Date());

	protected readonly value = signal<Date | null>(null);
	protected readonly disabled = signal(false);

	protected readonly todayDisabled = computed(() => {
		const today = new Date();
		const mode = this.mode();
		return this.disabled() || !isAfterMin(today, this.min(), mode, this.#weekOptions) || !isBeforeMax(today, this.max(), mode, this.#weekOptions) || !!this.getCellInfo()?.(today, mode)?.disabled;
	});

	#onChange?: (value: Date | string | null) => void;
	protected onTouched?: () => void;

	protected readonly dateInput = viewChild(DateInputComponent);

	constructor() {
		effect(() => {
			const dateInput = this.dateInput();
			dateInput?.registerFilterPillClosePopover(() => {
				// Called when a date is picked in the calendar. Closing destroys the field before it emits its value: read it now
				this.dateChanged(dateInput.selectedDate(), true);
				this.popoverRef().close();
			});
		});
	}

	protected selectToday(): void {
		// Read on click: the page may have been open since yesterday
		this.#select(normalizeDate(this.mode(), new Date(), this.#weekOptions));
		this.popoverRef().close();
		this.onTouched?.();
	}

	protected dateChanged(date: Date | null, valid: boolean): void {
		// The screen always shows a date: an erased or unselectable text is not a new value
		if (date && valid) {
			this.#select(date);
		}
	}

	#select(date: Date): void {
		this.value.set(date);
		this.#onChange?.(this.format() === DATE_FORMAT.DATE_ISO ? transformDateToDateISO(date) : date);
	}

	writeValue(value: Date | string | null): void {
		this.value.set(transformDateInputToDate(value));
	}

	registerOnChange(fn: (value: Date | string | null) => void): void {
		this.#onChange = fn;
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		this.disabled.set(isDisabled);
	}
}
