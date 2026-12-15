const TABLE_CELL_SELECTOR = 'td, th, [role="cell"], [role="gridcell"], [role="rowheader"], [role="columnheader"]';
const LAYOUT_TABLE_SELECTOR = 'table[role="presentation"], table[role="none"]';
// Content announced by screen readers without being text: image alternatives, named elements, controls.
const ACCESSIBLE_CONTENT_SELECTOR = 'img[alt]:not([alt=""]), [role="img"], [aria-label], [aria-labelledby], a[href], button, input, select, textarea';

/**
 * Whether the element is in a table cell with no other accessible content, which screen readers announce as empty.
 */
export function isAloneInTableCell(element: HTMLElement): boolean {
	let cell = element.parentElement?.closest(TABLE_CELL_SELECTOR);
	let table = cell?.closest('table');
	// Cells of a layout table (`role="presentation"` or `role="none"`) are not announced as cells.
	while (table?.matches(LAYOUT_TABLE_SELECTOR)) {
		cell = table.parentElement?.closest(TABLE_CELL_SELECTOR);
		table = cell?.closest('table');
	}
	if (!cell) {
		return false;
	}
	const clone = cell.cloneNode(true) as Element;
	clone.querySelectorAll('lu-no-value, [aria-hidden="true"]').forEach((ignored) => ignored.remove());
	return !clone.textContent?.trim() && !clone.querySelector(ACCESSIBLE_CONTENT_SELECTOR);
}
