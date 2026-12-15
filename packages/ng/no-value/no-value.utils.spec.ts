import { isAloneInTableCell } from './no-value.utils';

/**
 * Renders the HTML and returns its `lu-no-value` element.
 */
function noValueIn(html: string): HTMLElement {
	document.body.innerHTML = html;
	return document.querySelector('lu-no-value')!;
}

describe(isAloneInTableCell.name, () => {
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it.each([
		['a table cell', '<table><tr><td><lu-no-value></lu-no-value></td></tr></table>'],
		['a table header cell', '<table><tr><th><lu-no-value></lu-no-value></th></tr></table>'],
		['an ARIA cell', '<div role="table"><div role="row"><div role="cell"><lu-no-value></lu-no-value></div></div></div>'],
		['an ARIA grid cell', '<div role="grid"><div role="row"><div role="gridcell"><lu-no-value></lu-no-value></div></div></div>'],
		['an element of a table cell', '<table><tr><td><div><lu-no-value></lu-no-value></div></td></tr></table>'],
		['a table cell with content hidden from assistive technologies', '<table><tr><td><span aria-hidden="true">★</span><lu-no-value></lu-no-value></td></tr></table>'],
		['a table cell with a decorative image', '<table><tr><td><img src="" alt="" /><lu-no-value></lu-no-value></td></tr></table>'],
		['a layout table in a table cell', '<table><tr><td><table role="none"><tr><td><lu-no-value></lu-no-value></td></tr></table></td></tr></table>'],
	])('should be alone in %s', (_, html) => {
		expect(isAloneInTableCell(noValueIn(html))).toBe(true);
	});

	it.each([
		['outside a table', '<p><lu-no-value></lu-no-value></p>'],
		['in a table cell with a text', '<table><tr><td>Manager: <lu-no-value></lu-no-value></td></tr></table>'],
		['in a table cell with an image alternative', '<table><tr><td><img src="" alt="Manager" /><lu-no-value></lu-no-value></td></tr></table>'],
		['in a table cell with a named control', '<table><tr><td><button type="button" aria-label="Edit"></button><lu-no-value></lu-no-value></td></tr></table>'],
		['in a table cell with a form control', '<table><tr><td><input type="checkbox" /><lu-no-value></lu-no-value></td></tr></table>'],
		['in a cell of a layout table', '<table role="presentation"><tr><td><lu-no-value></lu-no-value></td></tr></table>'],
	])('should not be alone %s', (_, html) => {
		expect(isAloneInTableCell(noValueIn(html))).toBe(false);
	});
});
