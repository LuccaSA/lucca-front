import type { Locator } from '@playwright/test';
import { LuHarness } from '../core/harness.ts';
import { type CalendarDay, formatCalendarDay, type LuCalendarDate, toCalendarDay } from './calendar-date.ts';

/**
 * The buttons that page the calendar back and forth. They sit next to the calendar rather than in
 * it, and carry nothing but a translated label: only their class tells them apart from the cells.
 */
const PREVIOUS_BUTTON_SELECTOR = '.calendarWrapper-navigation-button >> nth=0';
const NEXT_BUTTON_SELECTOR = '.calendarWrapper-navigation-button >> nth=-1';

/**
 * One calendar of the panel. A range input lays two of them side by side, sharing the buttons that
 * page them: the first one is the one the harness turns and reads.
 */
const CALENDAR_SELECTOR = 'lu-calendar2 >> nth=0';

/**
 * The cells of the days that belong to the month shown. The grid also shows the end of the
 * previous month and the start of the next one, whose cells carry the same numbers and expose
 * nothing to tell them apart but this class.
 */
const MONTH_DAY_CELL_SELECTOR = 'td:not(.is-overflow)';

/** How many times the years are paged at most to reach one, a century and then some. */
const MAX_YEAR_PAGES = 20;

/** How many times the months are paged at most to reach one, when the years can't be shown. */
const MAX_MONTH_PAGES = 1200;

/** February, the only month shorter than 30 days, which tells where the calendar stands. */
const FEBRUARY = 1;

type CalendarView = 'day' | 'month' | 'year';

/**
 * The calendar of a date input, open in its panel. Obtained from the input's harness, never built
 * by hand.
 *
 * A calendar cell only exposes its number — `5`, not `5 December 2026` — and the month shown is
 * only ever named in the language of the application. A day is therefore reached by position, the
 * way a user does, which works whatever that language is:
 * - when the calendar lets its view change, it zooms out to the years, takes the year by its
 *   number, the month by its place in the year, then the day by its number;
 * - when it does not, as in a range input, it pages month by month. The year is read from the
 *   heading, where it is written in digits, and the month is told by February — the only month
 *   shorter than 30 days — or by the year changing on the way.
 */
export class LuCalendarHarness extends LuHarness {
	constructor(host: Locator) {
		super(host);
	}

	/** Whether the calendar refuses a day, or the whole month or year it belongs to. Shows its month. */
	async isDateDisabled(date: LuCalendarDate): Promise<boolean> {
		const cell = await this.#reach(toCalendarDay(date));
		return cell === null || (await this.#isDayRefused(cell));
	}

	/** Whether a day is part of what the calendar holds: the date, or a day of the range. Shows its month. */
	async isDateSelected(date: LuCalendarDate): Promise<boolean> {
		const cell = await this.#reach(toCalendarDay(date));
		return cell !== null && (await cell.getAttribute('aria-selected')) === 'true';
	}

	/**
	 * Clicks a day, after turning the calendar to its month. Throws when the calendar refuses that
	 * day, rather than clicking a cell that would do nothing.
	 */
	async pickDate(date: LuCalendarDate): Promise<void> {
		const day = toCalendarDay(date);
		const cell = await this.#reach(day);
		if (cell === null || (await this.#isDayRefused(cell))) {
			throw new Error(`The calendar refuses ${formatCalendarDay(day)}.`);
		}
		await cell.getByRole('button').click();
	}

	/**
	 * Turns the calendar to the month of a day and returns that day's cell, `null` when the calendar
	 * refuses the year or the month on the way — which it then refuses the day with.
	 */
	async #reach({ year, monthIndex, day }: CalendarDay): Promise<Locator | null> {
		if (await this.#canChangeView()) {
			if (!(await this.#zoomTo(year, monthIndex))) {
				return null;
			}
		} else {
			await this.#pageTo(year, monthIndex);
		}
		return this.#grid()
			.locator(MONTH_DAY_CELL_SELECTOR)
			.filter({ hasText: startsWithNumber(day) });
	}

	/** Whether the heading offers to change the view, which a range input's calendars never do. */
	async #canChangeView(): Promise<boolean> {
		await this.#grid().waitFor();
		return (await this.#view()) !== 'day' || (await (await this.#header()).getByRole('button').count()) > 0;
	}

	/** Zooms out to the years, then into the year and the month — `false` when either is refused. */
	async #zoomTo(year: number, monthIndex: number): Promise<boolean> {
		await this.#showYears();
		if (!(await this.#openYear(year))) {
			return false;
		}
		const month = this.#cells().nth(monthIndex);
		if (await month.isDisabled()) {
			return false;
		}
		await this.#clickAndWaitForGone(month, this.#grid());
		return true;
	}

	/** Zooms out to the years, whichever view the calendar is on. */
	async #showYears(): Promise<void> {
		// Two zooms at most: from the days, the header offers the year directly.
		for (let zoom = 0; zoom < 2; zoom++) {
			if ((await this.#view()) === 'year') {
				return;
			}
			// The header names the month and the year shown, the year last.
			const yearButton = (await this.#header()).getByRole('button').last();
			await this.#clickAndWaitForGone(yearButton, this.#grid());
		}
		throw new Error('The calendar did not show its years.');
	}

	/** Pages through the years until one is shown, then opens it — `false` when it is refused. */
	async #openYear(year: number): Promise<boolean> {
		for (let page = 0; page < MAX_YEAR_PAGES; page++) {
			const shown = (await this.#cells().allTextContents()).map((text) => Number.parseInt(text.trim(), 10));
			if (year < Math.min(...shown)) {
				await this.#clickAndWaitForGone(this.host.locator(PREVIOUS_BUTTON_SELECTOR), this.#cells().first());
			} else if (year > Math.max(...shown)) {
				await this.#clickAndWaitForGone(this.host.locator(NEXT_BUTTON_SELECTOR), this.#cells().first());
			} else {
				const cell = this.#cells().filter({ hasText: startsWithNumber(year) });
				if (await cell.isDisabled()) {
					return false;
				}
				await this.#clickAndWaitForGone(cell, this.#grid());
				return true;
			}
		}
		throw new Error(`The calendar did not reach ${year} within ${MAX_YEAR_PAGES} pages.`);
	}

	/**
	 * Pages month by month until the month of a day is shown.
	 *
	 * Which month is shown is not known at first: it heads for the year, and learns the month from
	 * the first February it meets or the first change of year it pages through — January going
	 * forth, December going back.
	 */
	async #pageTo(year: number, monthIndex: number): Promise<void> {
		let shownMonth: number | null = null;
		for (let page = 0; page < MAX_MONTH_PAGES; page++) {
			const shownYear = await this.#shownYear();
			if (shownMonth === null && (await this.#isFebruary())) {
				shownMonth = FEBRUARY;
			}
			const distance: number = shownMonth === null ? Math.sign(year - shownYear) || -1 : (year - shownYear) * 12 + monthIndex - shownMonth;
			if (distance === 0) {
				return;
			}
			const forth: boolean = distance > 0;
			await this.#turnPage(forth);
			if (shownMonth !== null) {
				shownMonth = (shownMonth + (forth ? 1 : 11)) % 12;
			} else if ((await this.#shownYear()) !== shownYear) {
				shownMonth = forth ? 0 : 11;
			}
		}
		throw new Error(`The calendar did not reach ${formatCalendarDay({ year, monthIndex, day: 1 }).slice(0, 7)} within ${MAX_MONTH_PAGES} pages.`);
	}

	/** Pages one month, and waits for the heading to name another one. */
	async #turnPage(forth: boolean): Promise<void> {
		const header = await this.#header();
		const before = await header.textContent();
		await this.host.locator(forth ? NEXT_BUTTON_SELECTOR : PREVIOUS_BUTTON_SELECTOR).click();
		await header.filter({ hasNotText: before ?? '' }).waitFor();
	}

	/** The year the heading names, written in digits whatever the language. */
	async #shownYear(): Promise<number> {
		const heading = (await (await this.#header()).textContent()) ?? '';
		const year = /\d{4}/.exec(heading);
		if (!year) {
			throw new Error(`The calendar heading "${heading.trim()}" names no year the harness can read.`);
		}
		return Number(year[0]);
	}

	async #isFebruary(): Promise<boolean> {
		return (await this.#grid().locator(MONTH_DAY_CELL_SELECTOR).count()) < 30;
	}

	/**
	 * Which grid is shown: only the days have column headers, the names of the week days, and only
	 * the years have a heading with no button, there being nothing further to zoom out to. The cells
	 * don't tell: some languages write their months in digits too, `1月` in Japanese.
	 */
	async #view(): Promise<CalendarView> {
		await this.#grid().waitFor();
		if ((await this.#grid().getByRole('columnheader').count()) > 0) {
			return 'day';
		}
		return (await (await this.#header()).getByRole('button').count()) > 0 ? 'month' : 'year';
	}

	/** A refused day stays focusable for the keyboard, so it is announced through `aria-disabled`. */
	async #isDayRefused(cell: Locator): Promise<boolean> {
		return (await cell.getByRole('button').getAttribute('aria-disabled')) === 'true';
	}

	/** The heading the grid is labelled by, which holds the buttons that change the view. */
	async #header(): Promise<Locator> {
		return this.#calendar().locator(`[id="${await this.#grid().getAttribute('aria-labelledby')}"]`);
	}

	#calendar(): Locator {
		return this.host.locator(CALENDAR_SELECTOR);
	}

	#grid(): Locator {
		return this.#calendar().getByRole('grid');
	}

	/** The cells of the grid shown, each one a button. */
	#cells(): Locator {
		return this.#grid().getByRole('button');
	}

	/**
	 * Clicks, then waits for an element the click replaces to be gone. Every zoom redraws the grid,
	 * and the next step must read the new one, not the old one still on its way out.
	 */
	async #clickAndWaitForGone(target: Locator, replaced: Locator): Promise<void> {
		const handle = await replaced.elementHandle();
		try {
			await target.click();
			await handle?.waitForElementState('hidden');
		} finally {
			await handle?.dispose();
		}
	}
}

/** A cell whose text starts with this number, and not with a longer one: `5` but not `15` nor `25`. */
function startsWithNumber(value: number): RegExp {
	return new RegExp(`^\\s*${value}(?!\\d)`);
}
