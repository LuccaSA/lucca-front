import { ChangeDetectionStrategy, Component, computed, effect, inject, input, isDevMode, linkedSignal, LOCALE_ID, output, signal } from '@angular/core';
import { intlInputOptions, isNotNil, luBooleanAttribute, luNullableBooleanAttribute } from '@lucca-front/ng/core';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { addMonths, addYears, FirstWeekContainsDateOptions, isAfter, isBefore, isSameMonth, startOfDay, startOfMonth, startOfWeek, WeekOptions } from 'date-fns';
import { WEEK_INFO } from './calendar.token';
import { CalendarMode } from './calendar2/calendar-mode';
import { CellStatus } from './calendar2/cell-status';
import { DateRange, DateRangeInput } from './calendar2/date-range';
import { getDateFormat, getLocalizedDateFormat, getSeparator } from './date-format';
import { LU_DATE2_TRANSLATIONS } from './date2.translate';
import { Date2ClearBehavior, DATE_FORMAT, DateFormat } from './date2.type';
import { getJSFirstDayOfWeek, transformDateInputToDate, transformDateRangeInputToDateRange } from './utils';

@Component({
	selector: '',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export abstract class AbstractDateComponent {
	protected locale = inject(LOCALE_ID);
	#weekInfo = inject(WEEK_INFO);

	protected get weekOptions(): WeekOptions & FirstWeekContainsDateOptions {
		return { weekStartsOn: getJSFirstDayOfWeek(this.#weekInfo), firstWeekContainsDate: 4 };
	}
	protected separator = getSeparator(this.locale);
	protected readonly dateFormatWithMode = computed(() => getDateFormat(this.locale, this.mode()));
	intlDateTimeFormat = new Intl.DateTimeFormat(this.locale);

	intlDateTimeFormatMonth = new Intl.DateTimeFormat(this.locale, { month: 'numeric', year: 'numeric' });
	intlDateTimeFormatYear = new Intl.DateTimeFormat(this.locale, { year: 'numeric' });

	readonly intl = input(...intlInputOptions(LU_DATE2_TRANSLATIONS));

	onTouched?: () => void;
	readonly disabled = signal<boolean>(false);

	readonly format = input<DateFormat>(DATE_FORMAT.DATE);
	protected readonly inDateISOFormat = computed(() => this.format() === DATE_FORMAT.DATE_ISO);

	readonly ranges = input([], {
		transform: (v: readonly DateRange[] | readonly DateRangeInput[]) => v.map(transformDateRangeInputToDateRange).filter((range): range is DateRange => range !== null),
	});
	readonly hideToday = input(false, { transform: luBooleanAttribute });
	readonly hasTodayButton = input(false, { transform: luBooleanAttribute });
	readonly clearable = input(null, { transform: luNullableBooleanAttribute });
	readonly clearBehavior = input<Date2ClearBehavior>('clear');
	readonly hideWeekend = input(false, { transform: luBooleanAttribute });

	readonly mode = input<CalendarMode>('day');

	readonly getCellInfo = input<((day: Date, mode: CalendarMode) => CellStatus) | null>();

	readonly min = input(new Date('1/1/1000'), {
		transform: transformDateInputToDate,
	});
	readonly max = input(null, {
		transform: transformDateInputToDate,
	});
	readonly focusedDate = input(null, {
		transform: transformDateInputToDate,
	});

	readonly calendarModeInput = input<CalendarMode | null>(null, { alias: 'calendarMode' });
	readonly calendarMode = linkedSignal<CalendarMode>(() => this.calendarModeInput() ?? this.mode());

	readonly calendarModeChange = output<CalendarMode>();

	readonly panelOpened = output<void>();

	readonly panelClosed = output<void>();

	readonly dateFormatLocalized = computed(() => getLocalizedDateFormat(this.locale, this.mode(), this.intl().weekPrefix));

	protected readonly currentDate = signal(new Date());

	protected readonly tabbableDate = signal<Date | null>(null);

	protected changeCalendarMode(calendarMode: CalendarMode | null): void {
		if (calendarMode && calendarMode !== this.calendarMode()) {
			this.calendarMode.set(calendarMode);
			this.calendarModeChange.emit(calendarMode);
		}
	}

	protected constructor() {
		effect(() => {
			const focusedDate = this.focusedDate();
			if (focusedDate) {
				this.currentDate.set(startOfDay(focusedDate));
			}
		});
	}

	isInMinMax(date: Date, mode: CalendarMode): boolean {
		return this.isAfterMin(date, mode) && this.isBeforeMax(date, mode);
	}

	isAfterMin(date: Date, mode: CalendarMode): boolean {
		const min = this.min();
		if (!min) {
			return true;
		}

		switch (mode) {
			case 'day':
				return startOfDay(min).getTime() <= startOfDay(date).getTime();
			case 'week':
				// In week mode the emitted value is the start of the week, so min applies to it
				return startOfWeek(date, this.weekOptions).getTime() >= min.getTime();
			case 'month':
				return isBefore(startOfMonth(min), startOfMonth(date)) || isSameMonth(min, date);
			case 'year':
				return min.getFullYear() <= date.getFullYear();
			default:
				return true;
		}
	}

	isBeforeMax(date: Date, mode: CalendarMode): boolean {
		const max = this.max();
		if (max) {
			switch (mode) {
				case 'day':
					return startOfDay(max).getTime() >= startOfDay(date).getTime();
				case 'week':
					// In week mode the emitted value is the start of the week, so max applies to it
					return startOfWeek(date, this.weekOptions).getTime() <= max.getTime();
				case 'month':
					return isAfter(startOfMonth(max), startOfMonth(date)) || isSameMonth(max, date);
				case 'year':
					return max.getFullYear() >= date.getFullYear();
				default:
					return true;
			}
		}
		return true;
	}

	isValidDate(date: Date | null | undefined): date is Date {
		return isNotNil(date) && !isNaN(date.getTime());
	}

	// Clearing applies the default value without validating it, so an unselectable one would end up in the form
	protected warnOnUnselectableDefaultDate(componentName: string, date: Date | null | undefined): void {
		if (isDevMode() && isNotNil(date) && (!this.isValidDate(date) || !this.isInMinMax(date, this.mode()))) {
			console.warn(`[${componentName}] \`defaultValue\` should be a valid date between \`min\` and \`max\`, as clearing the field applies it.`);
		}
	}

	prev(mode: CalendarMode) {
		this.move(-1, mode);
	}

	next(mode: CalendarMode) {
		this.move(1, mode);
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	setDisabledState?(isDisabled: boolean): void {
		this.disabled.set(isDisabled);
	}

	move(direction: 1 | -1, mode: CalendarMode): void {
		switch (mode) {
			case 'year':
				this.currentDate.set(addYears(this.currentDate(), direction * 10));
				this.tabbableDate.set(addYears(this.tabbableDate() ?? 0, direction * 10));
				break;
			case 'month':
				this.currentDate.set(addYears(this.currentDate(), direction));
				this.tabbableDate.set(addYears(this.tabbableDate() ?? 0, direction));
				break;
			case 'week':
			case 'day':
				this.currentDate.set(addMonths(this.currentDate(), direction));
				this.tabbableDate.set(addMonths(this.tabbableDate() ?? 0, direction));
				break;
		}
	}

	escapeDown(event: Event, popoverRef: PopoverDirective): void {
		if (popoverRef.opened()) {
			// CDK hands Escape to the topmost overlay once it reaches the body. The calendar is already closed by
			// then, so a dialog or popover around the field would get it and close as well.
			event.stopPropagation();
			popoverRef.close();
		}
	}
}
