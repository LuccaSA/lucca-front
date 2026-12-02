import type { Locator } from '@playwright/test';
import { LuHarness } from '../core/harness.js';
import { LuFormFieldControl } from './form-field-control.js';

/**
 * What the text inputs share: a value typed as free text in a native control, and the state of the
 * form field wrapping it.
 *
 * The value is read as it is, spaces included: `'  a '` is not `'a'`. That differs on purpose from
 * the date inputs, which trim theirs: here the spaces are what the user typed, and part of the data.
 *
 * A field in presentation mode — the form field's `presentation`, or that of its form — renders its
 * value as read-only text, with no control and no label: it is not found by `byLabel`, and none of
 * these methods apply to it.
 */
export abstract class LuTextFieldBase extends LuHarness {
	/**
	 * The text the field holds, `null` when it is empty. Taken as it is, neither trimmed nor
	 * reformatted: a masked input reads as it displays (`FR76 3000 …`), and a textarea keeps its line
	 * breaks.
	 */
	async value(): Promise<string | null> {
		const value = await this.control().inputValue();
		return value.length > 0 ? value : null;
	}

	/** Whether the field holds any text, spaces included. */
	async hasValue(): Promise<boolean> {
		return (await this.value()) !== null;
	}

	/** Whether the field refuses interaction. */
	async isDisabled(): Promise<boolean> {
		return this.control().isDisabled();
	}

	/**
	 * Replaces the value, then leaves the field, as a user typing it and moving on does. Leaving it is
	 * what marks it touched, so that the form field validates it, and what the application's `blur`
	 * listeners wait for. `setValue('')` empties a field that offers no clear button.
	 *
	 * Throws on a disabled field, which a user cannot type in either.
	 */
	async setValue(text: string): Promise<void> {
		const control = await this.#editableControl();
		await control.fill(text);
		await control.blur();
	}

	/**
	 * Types text key by key at the very end of the current value, and stays in the field: for a mask
	 * that formats the value as it is typed, or for an application that reacts to each key. Call
	 * {@link blur} afterwards to have the field validated.
	 *
	 * Throws on a disabled field, which a user cannot type in either.
	 */
	async type(text: string): Promise<void> {
		const control = await this.#editableControl();
		await control.focus();
		await control.evaluate((element: HTMLInputElement | HTMLTextAreaElement) => {
			// `End` only reaches the end of the current line of a textarea, so the caret is placed
			// directly. An `email` input has no selection API and throws, but it is a single line.
			try {
				element.setSelectionRange(element.value.length, element.value.length);
			} catch {
				// Handled by the `End` below.
			}
		});
		await control.press('End');
		await control.pressSequentially(text);
	}

	/**
	 * Visits the field and leaves it, which is what marks it touched and lets the form field report
	 * it invalid — whether or not the test was in it already.
	 */
	async blur(): Promise<void> {
		const control = this.control();
		await control.focus();
		await control.blur();
	}

	/**
	 * The accessible description of the field, `null` when it has none: what a screen reader reads
	 * after its name. On a field the application describes no further, it is the inline message of its
	 * form field — its helper text, or the error message the application gives it while the field is
	 * invalid.
	 *
	 * Otherwise every description is there, in the order `aria-describedby` lists them, joined with a
	 * space: first the ones the application gives the input through `luInputDescribedBy`, then the
	 * inline message, then the ones it gives the form field through `extraDescribedBy`. Assert with
	 * `toContain` to look for the inline message alone.
	 *
	 * The form field updates it after the next render: read it through `expect.poll`.
	 */
	async description(): Promise<string | null> {
		return this.#formField().description();
	}

	/**
	 * Whether the form field reports the field invalid: it is invalid and has been left at least once,
	 * or the application forces it. A snapshot the form field updates after the next render: read it
	 * through `expect.poll` right after changing the value.
	 */
	async isInvalid(): Promise<boolean> {
		return this.#formField().isInvalid();
	}

	/** Whether the form field reports the field required, the way a screen reader announces it. */
	async isRequired(): Promise<boolean> {
		return this.#formField().isRequired();
	}

	/** The native control the user types in, which the form field labels and describes. */
	protected abstract control(): Locator;

	#formField(): LuFormFieldControl {
		return new LuFormFieldControl(this.control());
	}

	/** The control, once it is known to accept typing: Playwright would otherwise wait on it until it times out. */
	async #editableControl(): Promise<Locator> {
		const control = this.control();
		if (await control.isDisabled()) {
			throw new Error('The field is disabled: it cannot be typed in.');
		}
		return control;
	}
}
