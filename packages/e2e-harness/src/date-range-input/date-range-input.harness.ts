import type { Locator } from '@playwright/test';
import { LuCalendarHarness } from '../calendar/calendar.harness.ts';
import type { LuCalendarDate } from '../calendar/calendar-date.ts';
import { LuHarness } from '../core/harness.ts';
import { exactText, queryRoot, type LuHarnessScope, type LuHarnessText } from '../core/scope.ts';
import { locateByTestId } from '../select/locate.ts';

const HOST_SELECTOR = 'lu-date-range-input';

/**
 * The button that empties both dates. Its label is translated, but it is a `lu-clear`, whose own
 * tag is its most stable anchor.
 */
const CLEAR_SELECTOR = 'lu-clear';

/**
 * A `lu-date-range-input`: a period, from a start day to an end day, typed in its two fields,
 * picked from its calendars, or taken from one of the shortcuts it offers.
 *
 * Both dates are read as the text their fields display, not as `Date`s: turning that text into a
 * date needs the format of the application's locale, which a test has no business knowing better
 * than the input does. Assert on the text your user sees.
 */
export class LuDateRangeInputHarness extends LuHarness {
	protected constructor(host: Locator) {
		super(host);
	}

	/**
	 * Finds a date range input by the label of the form field wrapping it, matched as a substring.
	 *
	 * The input is a group of two fields, named by that label: each field is only named after the
	 * bound it holds.
	 */
	static byLabel(scope: LuHarnessScope, label: LuHarnessText): LuDateRangeInputHarness {
		// The group is looked for from the page, not from the scope: see `queryRoot`.
		return new LuDateRangeInputHarness(scope.locator(HOST_SELECTOR).filter({ has: queryRoot(scope).getByRole('group', { name: label }) }));
	}

	/** Finds a date range input by a `data-testid` carried by the `lu-date-range-input` element itself. */
	static byTestId(scope: LuHarnessScope, testId: string): LuDateRangeInputHarness {
		return new LuDateRangeInputHarness(locateByTestId(scope, HOST_SELECTOR, testId));
	}

	/** Wraps a date range input that was located by other means. */
	static from(host: Locator): LuDateRangeInputHarness {
		return new LuDateRangeInputHarness(host);
	}

	/** The text the start field displays, `null` when it is empty. */
	async startValue(): Promise<string | null> {
		return readField(this.#startField());
	}

	/** The text the end field displays, `null` when it is empty. */
	async endValue(): Promise<string | null> {
		return readField(this.#endField());
	}

	/** Whether either field displays anything: a period can be open on one side. */
	async hasValue(): Promise<boolean> {
		return (await this.startValue()) !== null || (await this.endValue()) !== null;
	}

	/** Whether the input refuses interaction. */
	async isDisabled(): Promise<boolean> {
		return this.#startField().isDisabled();
	}

	/** Whether the calendars are open. */
	async isOpen(): Promise<boolean> {
		return (await this.#startField().getAttribute('aria-expanded')) === 'true';
	}

	/** Opens the calendars and waits for them, doing nothing if they are already open. */
	async open(): Promise<void> {
		if (await this.isOpen()) {
			return;
		}
		await this.#startField().click();
		await (await this.#panel()).getByRole('grid').first().waitFor();
	}

	/** Closes the calendars and waits for them to be gone, doing nothing if they are already closed. */
	async close(): Promise<void> {
		if (!(await this.isOpen())) {
			return;
		}
		// Escape goes to the topmost overlay wherever the focus is, and the calendars take the focus.
		await this.page.keyboard.press('Escape');
		await this.#waitForClosed();
	}

	/**
	 * The calendars, opened if they are not already. Wide enough, the input lays two months side by
	 * side: the harness turns and reads the first one, which is where the period starts.
	 */
	async calendar(): Promise<LuCalendarHarness> {
		await this.open();
		return new LuCalendarHarness(await this.#panel());
	}

	/**
	 * Picks a period through the calendars, as a user clicking it does, whatever language and format
	 * the input is displayed in: from the start field, clicks the start day then the end day, and
	 * waits for the calendars to close.
	 *
	 * Throws when the calendar refuses either day, through `min`, `max` or `getCellInfo`.
	 */
	async selectRange(start: LuCalendarDate, end: LuCalendarDate): Promise<void> {
		// Through the start field, whatever the calendars are open on: that is the bound a click fills
		// first, and the end follows.
		await this.#startField().click();
		const panel = await this.#panel();
		const calendar = new LuCalendarHarness(panel);
		await calendar.pickDate(start);
		await calendar.pickDate(end);
		await this.#waitForClosed();
	}

	/**
	 * Types a period in both fields, then leaves them, as a user typing it does. The texts are taken
	 * as they are, so write them in the format the input displays: the one its placeholder shows,
	 * unless the application gives it a placeholder of its own.
	 */
	async typeRange(start: string, end: string): Promise<void> {
		await this.#startField().fill(start);
		await this.#endField().fill(end);
		await this.#endField().blur();
	}

	/** Whether the calendar refuses a day. Opens the calendars, on that day's month. */
	async isDateDisabled(date: LuCalendarDate): Promise<boolean> {
		return (await this.calendar()).isDateDisabled(date);
	}

	/** The label of every shortcut the input offers, in display order. Opens the calendars. */
	async shortcutLabels(): Promise<string[]> {
		await this.open();
		const labels = await (await this.#shortcuts()).allInnerTexts();
		return labels.map((label) => label.trim());
	}

	/** Takes a shortcut by its label, and waits for the calendars to close. */
	async selectShortcut(label: LuHarnessText): Promise<void> {
		await this.open();
		await (await this.#shortcuts()).filter({ hasText: exactText(label) }).click();
		await this.#waitForClosed();
	}

	/** Whether a clear button is offered right now, which needs the input both clearable and filled. */
	async canClear(): Promise<boolean> {
		return this.host.locator(CLEAR_SELECTOR).isVisible();
	}

	/** Empties both dates through the clear button. */
	async clear(): Promise<void> {
		await this.host.locator(CLEAR_SELECTOR).click();
	}

	#startField(): Locator {
		return this.host.getByRole('combobox').first();
	}

	#endField(): Locator {
		return this.host.getByRole('combobox').last();
	}

	/**
	 * Waits for the start field to stop announcing the calendars, which is what `isOpen` reads: the
	 * panel leaves the page a moment before the field catches up.
	 */
	async #waitForClosed(): Promise<void> {
		await this.#startField().and(this.page.locator('[aria-expanded="false"]')).waitFor();
	}

	/** The panel the calendars open in, at the end of the document, which both fields control. */
	async #panel(): Promise<Locator> {
		return this.ownerDocument.locator(`[id="${await this.#startField().getAttribute('aria-controls')}"]`);
	}

	/** The shortcuts are the only list of the panel, each one a button. */
	async #shortcuts(): Promise<Locator> {
		return (await this.#panel()).getByRole('list').getByRole('button');
	}
}

async function readField(field: Locator): Promise<string | null> {
	const value = (await field.inputValue()).trim();
	return value.length > 0 ? value : null;
}
