import type { Locator } from '@playwright/test';

/**
 * The cell holding a row's selection checkbox, relative to the row: the first cell, or the second
 * one behind the drag cell. The table puts `mod-selectable` and `mod-draggable` on every row it
 * renders those cells in, and nothing accessible marks them: the checkbox's name is the consumer's
 * `selectedLabel`, unknown here. Anchoring on the position, not on "the first checkbox of the
 * row", keeps a checkbox the consumer put in a data cell out of reach of `select()`.
 */
export const SELECTION_CELL_SELECTOR = ':scope.mod-selectable:not(.mod-draggable) > :nth-child(1), :scope.mod-selectable.mod-draggable > :nth-child(2)';

/**
 * Checks or unchecks a selection checkbox, doing nothing when it already is.
 *
 * Throws at once when there is no checkbox, or when it is disabled: Playwright would otherwise wait
 * for it to appear or to become enabled until the test times out.
 */
export async function setSelected(checkbox: Locator, selected: boolean, subject: string): Promise<void> {
	if ((await checkbox.count()) === 0) {
		throw new Error(`${subject} has no selection checkbox: the table is not \`selectable\`, or the row has no \`selectedLabel\`.`);
	}
	if (await checkbox.isDisabled()) {
		throw new Error(`The selection checkbox of ${subject.toLowerCase()} is disabled.`);
	}
	// `setChecked` checks the state took, and fails otherwise.
	await checkbox.setChecked(selected);
}
