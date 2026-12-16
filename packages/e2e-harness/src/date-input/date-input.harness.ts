import type { Locator } from '@playwright/test';
import { LuCalendarHarness } from '../calendar/calendar.harness.ts';
import type { LuCalendarDate } from '../calendar/calendar-date.ts';
import { LuHarness } from '../core/harness.ts';
import type { LuHarnessScope, LuHarnessText } from '../core/scope.ts';
import { locateByLabel, locateByTestId } from '../select/locate.ts';

const HOST_SELECTOR = 'lu-date-input';

/**
 * The button that empties the input. Its label is translated, but it is a `lu-clear`, whose own
 * tag is its most stable anchor.
 */
const CLEAR_SELECTOR = 'lu-clear';

/**
 * A `lu-date-input`: a day, typed in its field or picked from the calendar it opens.
 *
 * Its value is read as the text the field displays, not as a `Date`: turning that text into a date
 * needs the format of the application's locale, which a test has no business knowing better than
 * the input does. Assert on the text your user sees.
 */
export class LuDateInputHarness extends LuHarness {
	protected constructor(host: Locator) {
		super(host);
	}

	/** Finds a date input by the label of the form field wrapping it, matched as a substring. */
	static byLabel(scope: LuHarnessScope, label: LuHarnessText): LuDateInputHarness {
		return new LuDateInputHarness(locateByLabel(scope, HOST_SELECTOR, label));
	}

	/** Finds a date input by a `data-testid` carried by the `lu-date-input` element itself. */
	static byTestId(scope: LuHarnessScope, testId: string): LuDateInputHarness {
		return new LuDateInputHarness(locateByTestId(scope, HOST_SELECTOR, testId));
	}

	/** Wraps a date input that was located by other means. */
	static from(host: Locator): LuDateInputHarness {
		return new LuDateInputHarness(host);
	}

	/**
	 * The text the field displays, `null` when it is empty.
	 *
	 * A `humanized` input displays `Aujourd’hui` or `Mars 2026` rather than digits while it is not
	 * focused, and that is what this reads.
	 */
	async value(): Promise<string | null> {
		const value = (await this.#field().inputValue()).trim();
		return value.length > 0 ? value : null;
	}

	/** Whether the field displays anything. */
	async hasValue(): Promise<boolean> {
		return (await this.value()) !== null;
	}

	/** Whether the input refuses interaction. */
	async isDisabled(): Promise<boolean> {
		return this.#field().isDisabled();
	}

	/** Whether the calendar is open. */
	async isOpen(): Promise<boolean> {
		return (await this.#field().getAttribute('aria-expanded')) === 'true';
	}

	/** Opens the calendar and waits for it, doing nothing if it is already open. */
	async open(): Promise<void> {
		if (await this.isOpen()) {
			return;
		}
		await this.#field().click();
		await (await this.#panel()).getByRole('grid').waitFor();
	}

	/** Closes the calendar and waits for it to be gone, doing nothing if it is already closed. */
	async close(): Promise<void> {
		if (!(await this.isOpen())) {
			return;
		}
		// Escape goes to the topmost overlay wherever the focus is, and the calendar takes the focus.
		await this.page.keyboard.press('Escape');
		await this.#waitForClosed();
	}

	/** The calendar, opened if it is not already. */
	async calendar(): Promise<LuCalendarHarness> {
		await this.open();
		return new LuCalendarHarness(await this.#panel());
	}

	/**
	 * Picks a day through the calendar, as a user clicking it does, whatever language and format the
	 * input is displayed in. Opens the calendar, turns it to the day's month, clicks the day, and
	 * waits for the calendar to close.
	 *
	 * Throws when the calendar refuses that day, through `min`, `max` or `getCellInfo`.
	 */
	async selectDate(date: LuCalendarDate): Promise<void> {
		await (await this.calendar()).pickDate(date);
		await this.#waitForClosed();
	}

	/**
	 * Types a date in the field, then leaves it, as a user typing it does. The text is taken as it
	 * is, so write it in the format the input displays: the one its placeholder shows, unless the
	 * application gives it a placeholder of its own.
	 *
	 * A text the input cannot read is typed all the same, which is how its validation is tested.
	 */
	async typeDate(text: string): Promise<void> {
		const field = this.#field();
		await field.fill(text);
		await field.blur();
	}

	/** Whether the calendar refuses a day. Opens the calendar, on that day's month. */
	async isDateDisabled(date: LuCalendarDate): Promise<boolean> {
		return (await this.calendar()).isDateDisabled(date);
	}

	/** Whether a clear button is offered right now, which needs the input both clearable and filled. */
	async canClear(): Promise<boolean> {
		return this.host.locator(CLEAR_SELECTOR).isVisible();
	}

	/** Empties the input through its clear button. */
	async clear(): Promise<void> {
		await this.host.locator(CLEAR_SELECTOR).click();
	}

	#field(): Locator {
		return this.host.getByRole('combobox');
	}

	/**
	 * Waits for the field to stop announcing the calendar, which is what `isOpen` reads: the panel
	 * leaves the page a moment before the field catches up.
	 */
	async #waitForClosed(): Promise<void> {
		await this.#field().and(this.page.locator('[aria-expanded="false"]')).waitFor();
	}

	/** The panel the calendar opens in, at the end of the document, which the field controls. */
	async #panel(): Promise<Locator> {
		return this.ownerDocument.locator(`[id="${await this.#field().getAttribute('aria-controls')}"]`);
	}
}
