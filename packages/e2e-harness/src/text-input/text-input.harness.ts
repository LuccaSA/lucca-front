import type { Locator } from '@playwright/test';
import type { LuHarnessScope, LuHarnessText } from '../core/scope.ts';
import { locateByLabel, locateByTestId } from '../select/locate.ts';
import { readAriaReferences } from './aria-references.ts';
import { LuTextFieldBase } from './text-field.harness.ts';

const HOST_SELECTOR = 'lu-text-input';

/**
 * The control of the input. A tag rather than a role: an `<input type="password">` has no ARIA role
 * at all, so `getByRole('textbox')` cannot reach it, and the password toggle switches that very
 * element between `password` and `text`. `lu-text-input` renders exactly one `<input>`.
 */
const CONTROL_SELECTOR = 'input';

/**
 * The button that empties the input. Its label is translated, but it is a `lu-clear`, whose own
 * tag is its most stable anchor.
 */
const CLEAR_SELECTOR = 'lu-clear';

/**
 * A `lu-text-input`: one line of free text — or an email, a URL, a password — inside a form field.
 *
 * Besides the value and the state of its form field, it drives what the input adds around its
 * control: the clear button, the password toggle, and the prefix and suffix.
 */
export class LuTextInputHarness extends LuTextFieldBase {
	protected constructor(host: Locator) {
		super(host);
	}

	/**
	 * Finds a text input by the label of the form field wrapping it, matched as a substring,
	 * case-insensitive: the control is also named by its prefix and suffix, so the label is only a
	 * part of its name. A label only rendered for screen readers (`hiddenLabel`) is found all the same.
	 */
	static byLabel(scope: LuHarnessScope, label: LuHarnessText): LuTextInputHarness {
		return new LuTextInputHarness(locateByLabel(scope, HOST_SELECTOR, label));
	}

	/** Finds a text input by a `data-testid` carried by the `lu-text-input` element itself. */
	static byTestId(scope: LuHarnessScope, testId: string): LuTextInputHarness {
		return new LuTextInputHarness(locateByTestId(scope, HOST_SELECTOR, testId));
	}

	/** Wraps a text input that was located by other means. */
	static from(host: Locator): LuTextInputHarness {
		return new LuTextInputHarness(host);
	}

	/** Whether a clear button is offered right now, which needs the input both clearable (`hasClearer`) and filled. */
	async canClear(): Promise<boolean> {
		return this.host.locator(CLEAR_SELECTOR).isVisible();
	}

	/**
	 * Empties the input through its clear button, and waits for the button to be gone, which the
	 * input does once it holds nothing.
	 *
	 * The input resets its control, which also forgets that it was touched, and keeps the focus: a
	 * required field emptied this way is reported invalid once it is left, through {@link blur}.
	 */
	async clear(): Promise<void> {
		const clearButton = this.host.locator(CLEAR_SELECTOR);
		await clearButton.click();
		await clearButton.waitFor({ state: 'hidden' });
	}

	/** Whether the input offers to show the value it hides, which a `password` input does. */
	async canTogglePasswordVisibility(): Promise<boolean> {
		return (await this.#passwordToggle().count()) > 0;
	}

	/** Whether a password input displays its value in clear. `false` on an input that is not a password. */
	async isPasswordVisible(): Promise<boolean> {
		const toggle = this.#passwordToggle();
		if ((await toggle.count()) === 0) {
			return false;
		}
		return (await toggle.getAttribute('aria-pressed')) === 'true';
	}

	/**
	 * Displays the value of a password input in clear, and waits for the input to say it does, doing
	 * nothing if it already does. Throws on an input that is not a password.
	 */
	async showPassword(): Promise<void> {
		await this.#setPasswordVisibility(true);
	}

	/**
	 * Hides the value of a password input again, and waits for the input to say it does, doing
	 * nothing if it already does. Throws on an input that is not a password.
	 */
	async hidePassword(): Promise<void> {
		await this.#setPasswordVisibility(false);
	}

	/**
	 * The prefix shown before the value, as it is announced — `dollars` rather than the `$` displayed,
	 * which can also be an icon — or `null` when there is none.
	 */
	async prefix(): Promise<string | null> {
		return this.#addon(true);
	}

	/**
	 * The suffix shown after the value, as it is announced — `euros par jour` rather than the `€/j`
	 * displayed, which can also be an icon — or `null` when there is none.
	 */
	async suffix(): Promise<string | null> {
		return this.#addon(false);
	}

	protected override control(): Locator {
		return this.host.locator(CONTROL_SELECTOR);
	}

	/**
	 * The toggle of a password input: the only toggle button the input renders, `lu-clear` being a
	 * plain button. Its name is translated, so it is told apart by `aria-pressed`, which is also what
	 * says whether the value is shown.
	 */
	#passwordToggle(): Locator {
		return this.host.getByRole('button').and(this.host.locator('[aria-pressed]'));
	}

	async #setPasswordVisibility(visible: boolean): Promise<void> {
		// The toggle is counted, which never waits: wait for the field first, so that a field still
		// rendering is waited on, and a field that is not there fails as not found rather than as not
		// a password.
		await this.control().waitFor();
		if (!(await this.canTogglePasswordVisibility())) {
			throw new Error('The input is not a password input: it has no value to show or hide.');
		}
		if ((await this.isPasswordVisible()) === visible) {
			return;
		}
		const toggle = this.#passwordToggle();
		await toggle.click();
		// Rooted on the host rather than the page, so that both locators belong to the same frame.
		await toggle.and(this.host.locator(`[aria-pressed="${visible}"]`)).waitFor();
	}

	/**
	 * An addon, read through the control's `aria-labelledby`, which the input fills with its prefix
	 * and suffix. Of the elements it names, only those inside the input are addons: the form field's
	 * label and anything the application adds lie outside it. Nothing in ARIA tells a prefix from a
	 * suffix, so the side of the control each one sits on does, in document order.
	 */
	async #addon(beforeControl: boolean): Promise<string | null> {
		const references = await this.host.evaluate(readAriaReferences, { attribute: 'aria-labelledby', controlSelector: CONTROL_SELECTOR });
		const addon = references.find(({ inRoot, precedesControl, text }) => inRoot && precedesControl === beforeControl && text.length > 0);
		return addon?.text ?? null;
	}
}
