/**
 * The root of a pill. A pill has no role nor group of its own: its host element is the only one
 * holding both its trigger and its clear button.
 */
export const PILL_HOST_SELECTOR = 'lu-filter-pill';

/**
 * The part of a pill's trigger that shows its label. The label is folded into the trigger's
 * accessible name along with the value or the placeholder, and there is no telling them apart in
 * that name without knowing the translated placeholder and colon: reading it needs this class.
 */
export const PILL_LABEL_SELECTOR = '.filterPill-label';

/** Collapses whitespace, non-breaking spaces included, the way Playwright reads a text. */
export function normalizeText(text: string): string {
	return text.replace(/\s+/g, ' ').trim();
}

/** A pill's label as displayed, without the colon the pill adds once it holds a value (` :` in French). */
export function stripColon(label: string): string {
	return normalizeText(label).replace(/\s*:$/, '');
}
