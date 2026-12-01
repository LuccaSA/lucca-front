import type { Locator } from '@playwright/test';

/**
 * The querying subset shared by Playwright's `Page` and `Locator`.
 *
 * Every harness factory takes one: hand it a `Page` to search the whole document, or a `Locator`
 * to restrict the search to a subtree (a dialog, a form section, a table row…).
 */
export type LuHarnessScope = Pick<Locator, 'locator' | 'getByRole' | 'getByLabel' | 'getByTestId'>;

/**
 * A text matcher, accepted everywhere a harness takes a label. A `RegExp` is always tested as it
 * is; how a string is matched depends on what it names.
 *
 * - The label of a form field (`byLabel`) is matched as a substring, case-insensitive, the way
 *   Playwright's `getByLabel` does: several Lucca components fold their current value into the
 *   accessible name of their control, so the label is only ever a part of it.
 * - Everything else — an option, a value — is matched on its whole text, case-sensitive, with the
 *   surrounding whitespace ignored, the way Playwright's `exact: true` does. Real data is full of
 *   labels that contain one another (`Paris`, `Paris Nord`), and asking for one must never reach
 *   the other.
 */
export type LuHarnessText = string | RegExp;

/** Whitespace collapsed and trimmed, which is how Playwright reads the text of an element. */
function normalizeWhitespace(text: string): string {
	return text.replace(/\s+/g, ' ').trim();
}

/**
 * The pattern a whole text must match to be the one asked for, to hand to Playwright's `hasText`
 * — which on its own matches a string as a substring.
 */
export function exactText(text: LuHarnessText): RegExp {
	if (text instanceof RegExp) {
		return text;
	}
	const escaped = normalizeWhitespace(text)
		.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
		.replace(/ /g, '\\s+');
	return new RegExp(`^\\s*${escaped}\\s*$`);
}

/** Whether a text read off the page is the one asked for, by the same rule as {@link exactText}. */
export function matchesExactText(text: string, matcher: LuHarnessText): boolean {
	if (matcher instanceof RegExp) {
		return matcher.test(text);
	}
	return normalizeWhitespace(text) === normalizeWhitespace(matcher);
}
