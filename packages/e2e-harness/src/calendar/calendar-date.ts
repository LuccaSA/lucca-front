/**
 * A day, as a harness takes it: a `Date`, read in the zone it was built in — `new Date(2026, 11, 25)`
 * is Christmas wherever the test runs — or an ISO day, `'2026-12-25'`, read as written.
 *
 * A calendar is about days, not instants: the time of a `Date` is ignored.
 */
export type LuCalendarDate = Date | string;

/** A day broken down the way a calendar is navigated: by year, then month, then day. */
export interface CalendarDay {
	year: number;
	/** From 0 for January to 11 for December, like `Date.getMonth()`. */
	monthIndex: number;
	day: number;
}

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toCalendarDay(date: LuCalendarDate): CalendarDay {
	if (date instanceof Date) {
		if (Number.isNaN(date.getTime())) {
			throw new Error('Invalid Date given to a calendar harness.');
		}
		return { year: date.getFullYear(), monthIndex: date.getMonth(), day: date.getDate() };
	}
	const match = ISO_DAY.exec(date);
	if (match) {
		const day = { year: Number(match[1]), monthIndex: Number(match[2]) - 1, day: Number(match[3]) };
		// Rebuilt to reject what the pattern lets through, a 30th of February or a 13th month.
		const check = new Date(day.year, day.monthIndex, day.day);
		if (check.getFullYear() === day.year && check.getMonth() === day.monthIndex && check.getDate() === day.day) {
			return day;
		}
	}
	throw new Error(`"${date}" is not a day a calendar harness can take: give a Date, or an existing day written YYYY-MM-DD.`);
}

/** The day as an ISO day, which is how a harness names it in its errors. */
export function formatCalendarDay({ year, monthIndex, day }: CalendarDay): string {
	return `${String(year).padStart(4, '0')}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
