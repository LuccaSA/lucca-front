import { describe, expect, it } from 'vitest';
import { formatCalendarDay, toCalendarDay } from './calendar-date.js';

describe('toCalendarDay', () => {
	it('reads a Date in the zone it was built in', () => {
		expect(toCalendarDay(new Date(2024, 1, 29))).toEqual({ year: 2024, monthIndex: 1, day: 29 });
	});

	it('reads an ISO day as written, whatever the zone', () => {
		expect(toCalendarDay('2026-12-01')).toEqual({ year: 2026, monthIndex: 11, day: 1 });
	});

	it('refuses anything else than an existing ISO day', () => {
		expect(() => toCalendarDay('01/12/2026')).toThrow('01/12/2026');
		expect(() => toCalendarDay('2026-02-30')).toThrow('2026-02-30');
		expect(() => toCalendarDay(new Date(Number.NaN))).toThrow();
	});
});

describe('formatCalendarDay', () => {
	it('writes a day as an ISO day', () => {
		expect(formatCalendarDay({ year: 2026, monthIndex: 0, day: 5 })).toBe('2026-01-05');
	});
});
