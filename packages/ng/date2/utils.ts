import { isNil } from '@lucca-front/ng/core';
import { Day, FirstWeekContainsDate, isSameDay, isSameMonth, isSameWeek, isSameYear, lightFormat, parse, startOfDecade, startOfMonth, startOfYear, WeekOptions } from 'date-fns';
import { CalendarWeekDay, CalendarWeekInfo } from './calendar.token';
import { CalendarMode } from './calendar2/calendar-mode';
import { OpenDateRange, OpenDateRangeInput } from './calendar2/open-date-range';
import { DATE_ISO_FORMAT } from './date2.type';

export function getIntlWeekDay(date: Date): CalendarWeekDay {
	return (date.getDay() || 7) as CalendarWeekDay;
}

export function getJSFirstDayOfWeek(weekInfo: CalendarWeekInfo): Day {
	return (weekInfo.firstDay % 7) as Day;
}

export function getWeekNumberOptions(weekInfo: CalendarWeekInfo): { weekStartsOn: Day; firstWeekContainsDate: FirstWeekContainsDate } {
	const weekStartsOn = getJSFirstDayOfWeek(weekInfo);
	// Monday-start locales follow ISO 8601 numbering (the first week of the year is the one containing January 4th),
	// others (like en-US) number the week containing January 1st as week 1.
	return { weekStartsOn, firstWeekContainsDate: weekStartsOn === 1 ? 4 : 1 };
}

const modeToComparator: Record<CalendarMode, (a: Date, b: Date) => boolean> = {
	day: isSameDay,
	week: isSameWeek,
	month: isSameMonth,
	year: isSameYear,
};

const modeToCalendarComparator: Record<CalendarMode, (a: Date, b: Date) => boolean> = {
	day: isSameMonth,
	week: isSameWeek,
	month: isSameYear,
	year: (a, b) => Math.floor(a.getFullYear() / 10) === Math.floor(b.getFullYear() / 10),
};

const modeToPeriodStart: Record<CalendarMode, (date: Date) => Date> = {
	day: startOfMonth,
	week: startOfMonth, // week mode pages by month (the grid shows a full month of weeks)
	month: startOfYear,
	year: startOfDecade,
};

export function comparePeriods(mode: CalendarMode | null, a: Date, b: Date, weekOptions?: WeekOptions): boolean {
	if (!mode) return false;
	if (mode === 'week') return isSameWeek(a, b, weekOptions);
	return modeToComparator[mode](a, b);
}

export function compareCalendarPeriods(mode: CalendarMode, a: Date, b: Date): boolean {
	return mode ? modeToCalendarComparator[mode](a, b) : false;
}

export function startOfPeriod(mode: CalendarMode | null, date: Date): Date {
	return mode ? modeToPeriodStart[mode](date) : date;
}

function stringToDateISO(value: string): Date {
	const res = parse(value, DATE_ISO_FORMAT, new Date());
	if (isNaN(+res)) {
		throw new Error('Invalid date: your input should be a valid iso date string (yyyy-MM-dd), received: ' + value);
	}
	return res;
}

export function transformDateInputToDate(value: null | undefined): null;
export function transformDateInputToDate(value: Date | string): Date;
// Last overload: the one Angular reads to type the inputs using this transform, so it must accept undefined,
// which signal forms bind to min and max when the field has no such rule
export function transformDateInputToDate(value: Date | string | null | undefined): Date | null;
export function transformDateInputToDate(value: Date | null | undefined | string): Date | null {
	if (isNil(value)) {
		return null;
	}
	if (value instanceof Date) {
		return value;
	}
	return stringToDateISO(value);
}

export function transformDateToDateISO(value: null): null;
export function transformDateToDateISO(value: Date): string;
export function transformDateToDateISO(value: Date | null): string | null {
	if (isNil(value)) {
		return null;
	}

	return lightFormat(value, DATE_ISO_FORMAT);
}

function isDateRangeInput(value: OpenDateRangeInput | OpenDateRange): value is OpenDateRangeInput {
	return typeof value.start === 'string' || typeof value.end === 'string';
}

export function transformDateRangeInputToDateRange(value: OpenDateRange | null | undefined | OpenDateRangeInput): OpenDateRange | null {
	if (isNil(value)) {
		return null;
	}

	if (!isDateRangeInput(value)) {
		return value;
	}

	return {
		...value,
		start: value.start ? transformDateInputToDate(value.start) : null,
		end: value.end ? transformDateInputToDate(value.end) : null,
	};
}

/**
 * Bound a range is anchored on: its start when it has one, its end otherwise. A range open on
 * its start is displayed from its end, the same way an incomplete one is displayed from its start.
 */
export function getDateRangeAnchor(range: OpenDateRange | null | undefined): Date | null {
	return range?.start ?? range?.end ?? null;
}

export function transformDateRangeToDateRangeInput(value: OpenDateRange): OpenDateRangeInput {
	return {
		...value,
		start: value.start ? transformDateToDateISO(value.start) : null,
		end: value.end ? transformDateToDateISO(value.end) : null,
	};
}

/**
 * Whether the newly focused element still belongs to a date field: its host or its calendar.
 * The whole overlay pane of the calendar is considered, to include the focus trap anchors around it.
 */
export function isFocusWithinField(focusedElement: Node, host: HTMLElement, calendar: HTMLElement | undefined): boolean {
	const calendarArea = calendar?.closest('.cdk-overlay-pane') ?? calendar;
	return host.contains(focusedElement) || !!calendarArea?.contains(focusedElement);
}
