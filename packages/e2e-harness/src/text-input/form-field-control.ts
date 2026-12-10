import type { Locator } from '@playwright/test';
import { readAriaReferences } from './aria-references.ts';

/**
 * What a `lu-form-field` tells about the control it wraps: its description, and whether it is
 * required or invalid.
 *
 * Everything is read off the control itself — the native `<input>` or `<textarea>` carrying
 * `luInput` — through the ARIA attributes the form field writes on it, which is also what a screen
 * reader goes through. It never looks at the `lu-form-field` element nor at its classes, so it
 * answers the same for any control a form field wraps.
 *
 * Internal for now: the text input harnesses expose its readers as their own methods.
 */
export class LuFormFieldControl {
	/** Wraps the control a form field labels and describes. */
	constructor(private readonly control: Locator) {}

	/**
	 * The accessible description of the control, `null` when it has none. Read through
	 * `aria-describedby`, in the order it lists them, each description with its whitespace collapsed
	 * and joined to the next with a space. The input directive writes that order: first the
	 * descriptions the application gives it through `luInputDescribedBy`, then the form field's
	 * inline message — its helper text, or the error message the application gives it while the
	 * field is invalid — then the descriptions given to the form field through `extraDescribedBy`.
	 *
	 * Like {@link isInvalid}, it follows the form field, which updates after the next render: poll it.
	 */
	async description(): Promise<string | null> {
		const references = await this.control.evaluate(readAriaReferences, { attribute: 'aria-describedby', controlSelector: null });
		const description = references
			.map(({ text }) => text)
			.filter((text) => text.length > 0)
			.join(' ');
		return description.length > 0 ? description : null;
	}

	/**
	 * Whether the form field reports the control invalid: it is invalid and has been touched — left
	 * at least once — or the application forces it through `invalid` or `statusControl`.
	 *
	 * A snapshot of `aria-invalid`, which the form field updates after the next render, so read it
	 * through `expect.poll` right after changing the value.
	 */
	async isInvalid(): Promise<boolean> {
		return (await this.control.getAttribute('aria-invalid')) === 'true';
	}

	/**
	 * Whether the form field reports the control required, through `aria-required`. The asterisk next
	 * to the label is hidden from screen readers, and the form field never sets the native `required`
	 * attribute, so this is the only signal there is.
	 */
	async isRequired(): Promise<boolean> {
		return (await this.control.getAttribute('aria-required')) === 'true';
	}
}
