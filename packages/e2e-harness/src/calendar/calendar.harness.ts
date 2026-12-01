import type { Locator } from '@playwright/test';
import { LuHarness } from '../core/harness.js';
import { type CalendarDay, formatCalendarDay, type LuCalendarDate, toCalendarDay } from './calendar-date.js';

/**
 * The buttons that page the calendar back and forth. They sit next to the calendar rather than in
 * it, and carry nothing but a translated label: only their class tells them apart from the cells.
 */
const PREVIOUS_BUTTON_SELECTOR = '.calendarWrapper-navigation-button >> nth=0';
const NEXT_BUTTON_SELECTOR = '.calendarWrapper-navigation-button >> nth=-1';

/**
 * The cells of the days that belong to the month shown. The grid also shows the end of the
 * previous month and the start of the next one, whose cells carry the same numbers and expose
 * nothing to tell them apart but this class.
 */
const MONTH_DAY_CELL_SELECTOR = 'td:not(.is-overflow)';

/** How many pages the calendar is turned at most to reach a year, a century and then some. */
const MAX_PAGES = 20;

type CalendarView = 'day' | 'month' | 'year';

/**
 * The calendar of a date input, open in its panel. Obtained from the input's harness, never built
 * by hand.
 *
 * A calendar cell only exposes its number — `5`, not `5 December 2026` — so a day can't be reached
 * by its name. It is reached by position instead, the way a user does, which does not depend on
 * the language the calendar is displayed in: the year by its number, the month by its place in
 * the year, then the day by its number among the days of that month.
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

	/** Whether a day is the one the calendar holds. Shows its month. */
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
		await this.#showYears();
		if (!(await this.#openYear(year))) {
			return null;
		}
		const month = this.#cells().nth(monthIndex);
		if (await month.isDisabled()) {
			return null;
		}
		await this.#clickAndWaitForGone(month, this.#grid());
		return this.#grid()
			.locator(MONTH_DAY_CELL_SELECTOR)
			.filter({ hasText: startsWithNumber(day) });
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
			if ((await yearButton.count()) === 0) {
				throw new Error('This calendar does not let its view change, which the harness needs to reach a day.');
			}
			await this.#clickAndWaitForGone(yearButton, this.#grid());
		}
		throw new Error('The calendar did not show its years.');
	}

	/** Pages through the years until one is shown, then opens it — `false` when it is refused. */
	async #openYear(year: number): Promise<boolean> {
		for (let page = 0; page < MAX_PAGES; page++) {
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
		throw new Error(`The calendar did not reach ${year} within ${MAX_PAGES} pages.`);
	}

	/**
	 * Which grid is shown: only the days have column headers, the names of the week days, and only
	 * the years are written in digits.
	 */
	async #view(): Promise<CalendarView> {
		await this.#grid().waitFor();
		if ((await this.#grid().getByRole('columnheader').count()) > 0) {
			return 'day';
		}
		const first = await this.#cells().first().textContent();
		return /^\s*\d/.test(first ?? '') ? 'year' : 'month';
	}

	/** A refused day stays focusable for the keyboard, so it is announced through `aria-disabled`. */
	async #isDayRefused(cell: Locator): Promise<boolean> {
		return (await cell.getByRole('button').getAttribute('aria-disabled')) === 'true';
	}

	/** The heading the grid is labelled by, which holds the buttons that change the view. */
	async #header(): Promise<Locator> {
		return this.host.locator(`[id="${await this.#grid().getAttribute('aria-labelledby')}"]`);
	}

	#grid(): Locator {
		return this.host.getByRole('grid');
	}

	/** The cells of the grid shown, each one a button. */
	#cells(): Locator {
		return this.#grid().getByRole('button');
	}

	/**
	 * Clicks, then waits for an element the click replaces to be gone. Every move redraws the grid,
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
