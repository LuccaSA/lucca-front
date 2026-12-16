import type { Locator } from '@playwright/test';
import { LuCalendarHarness } from '../calendar/calendar.harness.ts';
import type { LuCalendarDate } from '../calendar/calendar-date.ts';
import { LuHarness } from '../core/harness.ts';
import { queryRoot, type LuHarnessScope, type LuHarnessText } from '../core/scope.ts';
import { LuMultiSelectHarness } from '../multi-select/multi-select.harness.ts';
import { locateByTestId } from '../select/locate.ts';
import { LuSimpleSelectHarness } from '../simple-select/simple-select.harness.ts';
import { normalizeText, PILL_HOST_SELECTOR, PILL_LABEL_SELECTOR, stripColon } from './locate.ts';

/**
 * The trigger of a pill that opens a popover, told apart by the popover state it announces from
 * the pill's clear button and from the toggle of a checkbox pill.
 */
const TRIGGER_SELECTOR = '[aria-expanded]';

/**
 * The trigger `byLabel` looks for. An icon-only pill, the filter bar's add-filter pill as well as
 * one rendered with `iconOnly`, has no label part, its name being a mere icon alternative: it is
 * left out, and reached through `byTestId` or `from` instead.
 */
const LABELLED_TRIGGER_SELECTOR = `${TRIGGER_SELECTOR}:has(${PILL_LABEL_SELECTOR})`;

/**
 * The fields of a wrapped date input in the popover: one for a date, a start and an end for a date
 * range. Both inputs show the same calendar dialog, so their fields are what tells them apart.
 */
const DATE_FIELD_COUNT = { date: 1, range: 2 } as const;

/**
 * The part of the trigger that shows the value, or the placeholder while the pill is empty. It is
 * folded into the trigger's accessible name with the label, so reading it apart needs this class.
 */
const VALUE_SELECTOR = '.filterPill-value';

/**
 * Whether the pill holds a value, a default one included. Nothing in ARIA tells an empty pill
 * from a filled one, and the placeholder sits where the value does, as translated text: only this
 * state class of the trigger does.
 */
const FILLED_CLASS = 'is-filled';

/** Whether the pill holds its default value. No ARIA state reflects it: only this state class does. */
const DEFAULT_CLASS = 'is-default';

/**
 * The button that empties the pill. Its label is translated, but it is a `lu-clear`, whose own tag
 * is its most stable anchor. It lives in the pill's host, next to the trigger, never in the popover.
 */
const CLEAR_SELECTOR = 'lu-clear';

/**
 * The selects a pill can wrap. In pill mode they have no form field, hence no label to be found
 * by: their own element, in the popover, is what their harnesses wrap.
 */
const SIMPLE_SELECT_SELECTOR = 'lu-simple-select';
const MULTI_SELECT_SELECTOR = 'lu-multi-select';

/**
 * A `lu-filter-pill` wrapping a select, a multi select, a date input or a date range input: a
 * trigger showing the filter's label and value, opening a popover where the wrapped input is
 * driven, and a clear button.
 *
 * The value is read as the text the pill displays, which is what the user sees: the option's
 * label, the date in the application's format, or a count once a multi select holds several values.
 *
 * A checkbox pill is a different control, a toggle with no popover: see
 * `LuCheckboxFilterPillHarness`.
 */
export class LuFilterPillHarness extends LuHarness {
	protected constructor(host: Locator) {
		super(host);
	}

	/**
	 * Finds a pill by its label, matched as a case-insensitive substring of the label the trigger
	 * displays, its colon included once the pill is filled (`Établissement :`). The value and the
	 * placeholder, which the trigger's accessible name holds as well, never take part: a pill whose
	 * value contains another pill's label does not match it. A `RegExp` is tested as it is, on the
	 * label with its colon: `/^Date de début/` tells a pill apart from another whose label contains it.
	 *
	 * A multi select pill holding several values shows a count (`2 légumes`) in place of its label:
	 * the harness stops finding it as soon as a second value is picked, in the middle of a test as
	 * well. An icon-only pill (`iconOnly`) displays no label at all, and is never found by it. Find
	 * such pills with `byTestId`.
	 */
	static byLabel(scope: LuHarnessScope, label: LuHarnessText): LuFilterPillHarness {
		const root = queryRoot(scope);
		// Matched on the label part and not on the accessible name, which folds the value or the
		// placeholder into the label: those would make another pill's lookup ambiguous.
		const trigger = root
			.getByRole('button')
			.and(root.locator(LABELLED_TRIGGER_SELECTOR))
			.filter({ has: root.locator(PILL_LABEL_SELECTOR, { hasText: label }) });
		return new LuFilterPillHarness(scope.locator(PILL_HOST_SELECTOR).filter({ has: trigger }));
	}

	/** Finds a pill by a `data-testid` carried by the `lu-filter-pill` element itself. */
	static byTestId(scope: LuHarnessScope, testId: string): LuFilterPillHarness {
		return new LuFilterPillHarness(locateByTestId(scope, PILL_HOST_SELECTOR, testId));
	}

	/** Wraps a pill that was located by other means. */
	static from(host: Locator): LuFilterPillHarness {
		return new LuFilterPillHarness(host);
	}

	/**
	 * The label the pill displays, without the colon it adds once filled.
	 *
	 * A multi select pill holding several values displays a count (`2 légumes`) in place of its
	 * label, and that is what this reads. Throws on an icon-only pill, which displays no label, its
	 * label being only an icon alternative and a tooltip.
	 */
	async label(): Promise<string> {
		await this.#refuseIconOnly();
		return stripColon(await this.#trigger().locator(PILL_LABEL_SELECTOR).innerText());
	}

	/**
	 * The text the pill displays for its value, `null` when it is empty.
	 *
	 * A multi select holding several values displays their count (`2 légumes`) in place of the
	 * label, and that is what this reads: its values are read on `multiSelect()`. A date range
	 * reads as it is announced, `Du 07/12/2026 au 18/12/2026` in French. Throws on an icon-only
	 * pill, which shows no value.
	 */
	async value(): Promise<string | null> {
		if (!(await this.hasValue())) {
			return null;
		}
		const value = normalizeText(await this.#trigger().locator(VALUE_SELECTOR).innerText());
		return value.length > 0 ? value : this.label();
	}

	/**
	 * Whether the pill holds a value, a default one included. Throws on an icon-only pill, which
	 * shows no value.
	 */
	async hasValue(): Promise<boolean> {
		await this.#refuseIconOnly();
		return this.#hasClass(FILLED_CLASS);
	}

	/**
	 * Whether the pill holds its default value, which it shows as neutral and offers no clear for.
	 * Throws on an icon-only pill, which shows no value.
	 */
	async isDefault(): Promise<boolean> {
		await this.#refuseIconOnly();
		return this.#hasClass(DEFAULT_CLASS);
	}

	/** Whether the pill refuses interaction. */
	async isDisabled(): Promise<boolean> {
		return this.#trigger().isDisabled();
	}

	/** Whether the popover is open. */
	async isOpen(): Promise<boolean> {
		return (await this.#trigger().getAttribute('aria-expanded')) === 'true';
	}

	/** Opens the popover and waits for it, doing nothing if it is already open. */
	async open(): Promise<void> {
		if (await this.isOpen()) {
			return;
		}
		await this.#trigger().click();
		await this.#waitForExpanded(true);
		await (await this.#popover()).waitFor({ state: 'visible' });
	}

	/** Closes the popover and waits for the pill to announce it, doing nothing if it is already closed. */
	async close(): Promise<void> {
		if (!(await this.isOpen())) {
			return;
		}
		// Escape goes to the topmost overlay wherever the focus is, and the popover takes the focus.
		await this.page.keyboard.press('Escape');
		await this.#waitForExpanded(false);
	}

	/**
	 * Whether a clear button is offered right now, which needs the pill clearable, filled, not on its
	 * default value and not disabled.
	 */
	async canClear(): Promise<boolean> {
		return this.host.locator(CLEAR_SELECTOR).isVisible();
	}

	/**
	 * Empties the pill through its clear button, back to its default value when it has one, and waits
	 * for the button to be gone.
	 */
	async clear(): Promise<void> {
		const clear = this.host.locator(CLEAR_SELECTOR);
		await clear.click();
		// Back to a default value, the button leaves the page; emptied, it is only hidden.
		await clear.waitFor({ state: 'hidden' });
	}

	/**
	 * Opens the pill and returns the simple select it wraps, driven like any other.
	 *
	 * The harness is only valid while the pill is open: the select lives in the popover, and picking
	 * an option closes the whole pill. Read the result on the pill, through `value()`, and call this
	 * again for another pick. The select's own clear button is not rendered in a pill: clear the pill.
	 */
	async simpleSelect(): Promise<LuSimpleSelectHarness> {
		return LuSimpleSelectHarness.from(await this.#wrapped(SIMPLE_SELECT_SELECTOR, 'a simple select'));
	}

	/**
	 * Opens the pill and returns the multi select it wraps, driven like any other: picks keep the
	 * pill open, `close()` closes it. Its `selectedLabels()` reads every value the pill holds, where
	 * the pill itself only shows their count once there are several.
	 *
	 * The harness is only valid while the pill is open, as the select lives in the popover.
	 */
	async multiSelect(): Promise<LuMultiSelectHarness> {
		return LuMultiSelectHarness.from(await this.#wrapped(MULTI_SELECT_SELECTOR, 'a multi select'));
	}

	/**
	 * Opens the pill and returns the calendar of the date or date range input it wraps, which a pill
	 * shows right in its popover. Only valid while the pill is open.
	 *
	 * The date input harnesses are not used here: in a pill, their fields never open a calendar of
	 * their own, which is what those harnesses wait on.
	 */
	async calendar(): Promise<LuCalendarHarness> {
		return new LuCalendarHarness(await this.#calendarDialog());
	}

	/**
	 * Picks a day through the calendar of the date input the pill wraps, whatever language and
	 * format it is displayed in, and waits for the pill to close, as it does on a pick.
	 *
	 * Throws when the calendar refuses that day, through `min`, `max` or `getCellInfo`, and at once
	 * when the pill wraps a date range input, which `selectRange` drives.
	 */
	async selectDate(date: LuCalendarDate): Promise<void> {
		await new LuCalendarHarness(await this.#calendarDialog('date')).pickDate(date);
		await this.#waitForExpanded(false);
	}

	/**
	 * Picks a period through the calendars of the date range input the pill wraps: from the start
	 * field, clicks the start day then the end day, and waits for the pill to close, as it does once
	 * both are picked.
	 *
	 * Throws when the calendar refuses either day, and at once when the pill wraps a single date
	 * input, which `selectDate` drives.
	 */
	async selectRange(start: LuCalendarDate, end: LuCalendarDate): Promise<void> {
		const dialog = await this.#calendarDialog('range');
		// Through the start field, whatever the calendars were left on: that is the bound a click
		// fills first, and the end follows.
		await (await this.#popover()).getByRole('combobox').first().click();
		const calendar = new LuCalendarHarness(dialog);
		await calendar.pickDate(start);
		await calendar.pickDate(end);
		await this.#waitForExpanded(false);
	}

	/** The button that opens the popover, named after the label and the value. */
	#trigger(): Locator {
		return this.host.getByRole('button').and(this.page.locator(TRIGGER_SELECTOR));
	}

	async #hasClass(className: string): Promise<boolean> {
		const classes = (await this.#trigger().getAttribute('class')) ?? '';
		return classes.split(/\s+/).includes(className);
	}

	/** Waits for the trigger to announce the popover open or closed, which is what `isOpen` reads. */
	async #waitForExpanded(expanded: boolean): Promise<void> {
		await this.#trigger()
			.and(this.page.locator(`[aria-expanded="${expanded}"]`))
			.waitFor();
	}

	/**
	 * The popover, at the end of the document, which the trigger controls. The trigger only names
	 * it while it is open.
	 */
	async #popover(): Promise<Locator> {
		return this.ownerDocument.locator(`[id="${await this.#trigger().getAttribute('aria-controls')}"]`);
	}

	/**
	 * The calendar of a wrapped date or date range input, which a pill shows right in its popover:
	 * the dialog that holds the calendar and the buttons that page it. Given a kind, fails loudly
	 * when the pill wraps the other one, whose calendar would never close the pill the same way.
	 */
	async #calendarDialog(kind?: keyof typeof DATE_FIELD_COUNT): Promise<Locator> {
		await this.open();
		const popover = await this.#popover();
		const dialog = popover.getByRole('dialog');
		if ((await dialog.count()) === 0) {
			throw new Error('This filter pill does not wrap a date input nor a date range input.');
		}
		// The fields are outside the dialog, next to it in the popover.
		const fields = await popover.getByRole('combobox').count();
		if (kind && fields !== DATE_FIELD_COUNT[kind]) {
			throw new Error(`This filter pill does not wrap ${kind === 'date' ? 'a date input' : 'a date range input'}.`);
		}
		return dialog;
	}

	/**
	 * Fails loudly on an icon-only pill, whose trigger has no label part nor value part: reading
	 * either would wait until the timeout. The trigger is waited for first, so a pill still rendering
	 * is not taken for one.
	 */
	async #refuseIconOnly(): Promise<void> {
		const trigger = this.#trigger();
		await trigger.waitFor();
		if ((await trigger.locator(PILL_LABEL_SELECTOR).count()) === 0) {
			throw new Error('This filter pill is icon-only: it displays no label nor value.');
		}
	}

	/** Opens the pill and returns the input it wraps, failing loudly when it wraps another kind. */
	async #wrapped(selector: string, kind: string): Promise<Locator> {
		await this.open();
		const input = (await this.#popover()).locator(selector);
		if ((await input.count()) === 0) {
			throw new Error(`This filter pill does not wrap ${kind}.`);
		}
		return input;
	}
}
