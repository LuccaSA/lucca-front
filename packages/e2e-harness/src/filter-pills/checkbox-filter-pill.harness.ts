import type { Locator } from '@playwright/test';
import { LuHarness } from '../core/harness.js';
import { queryRoot, type LuHarnessScope, type LuHarnessText } from '../core/scope.js';
import { locateByTestId } from '../select/locate.js';
import { normalizeText, PILL_HOST_SELECTOR, PILL_LABEL_SELECTOR } from './locate.js';

/** The toggle of a checkbox pill, told apart from a popover pill's trigger by the state it announces. */
const TOGGLE_SELECTOR = '[aria-pressed]';

/**
 * A `lu-filter-pill` wrapping a checkbox: a toggle button showing the filter's label, with no
 * popover, no value and no clear button.
 */
export class LuCheckboxFilterPillHarness extends LuHarness {
	protected constructor(host: Locator) {
		super(host);
	}

	/**
	 * Finds a checkbox pill by its label, matched as a case-insensitive substring of its toggle's
	 * accessible name, which is the label alone. A `RegExp` is tested as it is:
	 * `/^Collaborateurs partis/` tells a pill apart from `Inclure les collaborateurs partis`.
	 */
	static byLabel(scope: LuHarnessScope, label: LuHarnessText): LuCheckboxFilterPillHarness {
		const root = queryRoot(scope);
		return new LuCheckboxFilterPillHarness(scope.locator(PILL_HOST_SELECTOR).filter({ has: root.getByRole('button', { name: label }).and(root.locator(TOGGLE_SELECTOR)) }));
	}

	/** Finds a checkbox pill by a `data-testid` carried by the `lu-filter-pill` element itself. */
	static byTestId(scope: LuHarnessScope, testId: string): LuCheckboxFilterPillHarness {
		return new LuCheckboxFilterPillHarness(locateByTestId(scope, PILL_HOST_SELECTOR, testId));
	}

	/** Wraps a checkbox pill that was located by other means. */
	static from(host: Locator): LuCheckboxFilterPillHarness {
		return new LuCheckboxFilterPillHarness(host);
	}

	/**
	 * The label the pill displays. It is the toggle's whole accessible name, but a name cannot be
	 * read through a locator: the label part is read instead.
	 */
	async label(): Promise<string> {
		return normalizeText(await this.#toggle().locator(PILL_LABEL_SELECTOR).innerText());
	}

	/** Whether the pill is checked. */
	async isChecked(): Promise<boolean> {
		return (await this.#toggle().getAttribute('aria-pressed')) === 'true';
	}

	/** Flips the pill, and waits for it to announce its new state. */
	async toggle(): Promise<void> {
		const checked = await this.isChecked();
		await this.#toggle().click();
		await this.#toggle()
			.and(this.page.locator(`[aria-pressed="${!checked}"]`))
			.waitFor();
	}

	/** Checks the pill, doing nothing if it is already checked. */
	async check(): Promise<void> {
		if (!(await this.isChecked())) {
			await this.toggle();
		}
	}

	/** Unchecks the pill, doing nothing if it is already unchecked. */
	async uncheck(): Promise<void> {
		if (await this.isChecked()) {
			await this.toggle();
		}
	}

	#toggle(): Locator {
		return this.host.getByRole('button').and(this.page.locator(TOGGLE_SELECTOR));
	}
}
