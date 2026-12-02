import { expect, type Page, test } from '@playwright/test';
import { LuDataTableHarness } from '../src/data-table/index.ts';
import { openStory, storyPath } from './story.ts';
import { DATA_TABLE_INJECT_STORY, DATA_TABLE_REORDER_STORY, DATA_TABLE_STORY } from './stories.ts';

/** The only data table of the story: none of them gives it a test id. */
function dataTable(page: Page): LuDataTableHarness {
	return LuDataTableHarness.from(page.locator('lu-data-table'));
}

/**
 * Takes the head, body and foot out of the table and puts them back a moment later, the way a table
 * waiting on a request renders: no story does, so a test reading it at once meets an empty table.
 */
async function renderLate(page: Page): Promise<void> {
	await page.locator('lu-data-table table').evaluate((table) => {
		const sections = Array.from(table.children);
		sections.forEach((section) => section.remove());
		setTimeout(() => table.append(...sections), 500);
	});
}

test.describe('LuDataTableHarness', () => {
	test.describe('columns and rows', () => {
		test('reads the column headers, leaving the drag column out', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);

			await expect.poll(() => dataTable(page).columnHeaders()).toEqual(['Header', 'Cell']);
		});

		test('leaves the selection column out of the column headers', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { selectable: true });
			await expect.poll(() => dataTable(page).columnHeaders()).toEqual(['header', 'header']);

			// Here the selection column comes after the drag one, and its head cell holds no checkbox.
			await openStory(page, DATA_TABLE_REORDER_STORY, { selectable: true });
			await expect.poll(() => dataTable(page).columnHeaders()).toEqual(['Header', 'Cell']);
		});

		test('counts the body rows only', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { lines: 4, tfoot: true });

			await expect.poll(() => dataTable(page).rowCount()).toBe(4);
		});

		test('finds a row rendered through a wrapper component', async ({ page }) => {
			await openStory(page, DATA_TABLE_INJECT_STORY);
			const table = dataTable(page);

			await expect.poll(() => table.rowCount()).toBe(2);
			expect(await table.row(1).values()).toHaveLength(8);
		});

		test('reads every row as a record keyed by column header', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);

			await expect
				.poll(() => dataTable(page).records())
				.toEqual([
					{ Header: 'Header 1', Cell: 'cell 1' },
					{ Header: 'Header 2', Cell: 'cell 2' },
					{ Header: 'Header 3', Cell: 'cell 3' },
				]);
		});

		test('reads one column of every row', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			const table = dataTable(page);

			await expect.poll(() => table.columnValues('Cell')).toEqual(['cell 1', 'cell 2', 'cell 3']);
			expect(await table.columnValues(0)).toEqual(['Header 1', 'Header 2', 'Header 3']);
		});

		test('reads a column by index when its header is not unique', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { lines: 3 });

			await expect.poll(() => dataTable(page).columnValues(1)).toEqual(['cell', 'cell', 'cell']);
		});

		test('returns a harness for every body row', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			await expect.poll(() => dataTable(page).rowCount()).toBe(3);

			const rows = await dataTable(page).rows();

			expect(rows).toHaveLength(3);
			expect(await rows[2]?.cell('Cell')).toBe('cell 3');
		});

		test('reads one row, and one of its cells by header, regexp or index', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			const table = dataTable(page);

			expect(await table.row(1).read()).toEqual({ Header: 'Header 2', Cell: 'cell 2' });
			expect(await table.row(2).cell('Cell')).toBe('cell 3');
			expect(await table.row(0).cell(0)).toBe('Header 1');
			expect(await table.row(0).cell(1)).toBe('cell 1');
			expect(await table.row(0).cell(/^Cel/)).toBe('cell 1');
			expect(await table.row(0).values()).toEqual(['Header 1', 'cell 1']);
		});

		test('keeps the cells of a wider row in column order', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { cols: 4 });

			// The row header comes first in the markup, then the data cells: a reading grouped by role would put it last.
			expect(await dataTable(page).row(0).values()).toEqual(['header', 'cell', 'cell', 'cell']);
		});

		test('names the known columns when asked for an unknown one', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);

			await expect(dataTable(page).row(0).cell('Nope')).rejects.toThrow(/"Header", "Cell"/);
		});

		test('refuses a column name that several headers share', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY);
			const table = dataTable(page);

			await expect(table.row(0).cell('header')).rejects.toThrow(/Several column headers/);
			await expect(table.row(0).read()).rejects.toThrow(/same text/);
			await expect(table.records()).rejects.toThrow(/same text/);
		});
	});

	test.describe('finding a row by its text', () => {
		test('finds a row by the whole text of one of its cells', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			const table = dataTable(page);

			expect(await (await table.findRow('cell 2')).read()).toEqual({ Header: 'Header 2', Cell: 'cell 2' });
			await expect.poll(() => table.hasRow('cell 2')).toBe(true);
			// Exact: `Header` never reaches `Header 1`.
			expect(await table.hasRow('cell')).toBe(false);
			expect(await table.hasRow('Header')).toBe(false);
		});

		test('restricts the search to one column', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			const table = dataTable(page);

			expect(await (await table.findRow('Header 3', 'Header')).cell('Cell')).toBe('cell 3');
			expect(await table.hasRow('Header 3', 'Cell')).toBe(false);
			expect(await table.hasRow(/^cell/, 1)).toBe(true);
		});

		test('refuses a text several rows hold, and reports a text no row holds', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			const table = dataTable(page);

			await expect(table.findRow(/Header \d/)).rejects.toThrow(/3 body rows of the data table hold/);
			expect(await table.hasRow('nope')).toBe(false);
			await expect(table.findRow('nope', undefined, { timeout: 300 })).rejects.toThrow(/No body row of the data table holds "nope"/);
			await expect(table.findRow('cell 1', 'Nope', { timeout: 300 })).rejects.toThrow(/"Header", "Cell"/);
		});

		test('matches a whole text exactly: a space never matches no space', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			const table = dataTable(page);
			await expect.poll(() => table.rowCount()).toBe(3);

			expect(await table.hasRow('cell1')).toBe(false);
			expect(await table.hasRow('Header1', 'Header')).toBe(false);
			// The asked text is read with its whitespace collapsed, like the cell.
			expect(await table.hasRow(' cell  1 ')).toBe(true);
		});

		test('tests a regexp against the text a cell reads as, not against its markup', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			const table = dataTable(page);
			await expect.poll(() => table.rowCount()).toBe(3);
			// No story has it, so it is built here: a cell whose template wraps its text in whitespace.
			await table.row(1).locator.evaluate((row) => {
				const cell = row.querySelector(':scope > :last-child');
				if (cell) {
					cell.textContent = '\n\t\t\tAlice\n\t\t';
				}
			});

			expect(await table.columnValues('Cell')).toEqual(['cell 1', 'Alice', 'cell 3']);
			expect(await table.hasRow(/^Alice$/)).toBe(true);
			expect(await (await table.findRow(/^Alice$/, 'Cell')).cell('Header')).toBe('Header 2');
		});

		test('waits for the table to render before resolving the column it searches', async ({ page }) => {
			// No wait for the story to render: the harness must do it.
			await page.goto(storyPath(DATA_TABLE_REORDER_STORY));
			const table = dataTable(page);

			expect(await (await table.findRow('Header 2', 'Header')).cell('Cell')).toBe('cell 2');
		});

		test('looks at the data cells only, not at the selection label', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY, { selectable: true });
			const table = dataTable(page);
			await expect.poll(() => table.rowCount()).toBe(3);

			expect(await table.hasRow('selectable')).toBe(false);
			expect(await table.hasRow('Header 1')).toBe(true);
		});

		test('matches the text a cell reads as', async ({ page }) => {
			// The first cell of this row breaks its text over two lines with a `<br>`.
			await openStory(page, DATA_TABLE_STORY, { verticalAlign: 'top' });
			const table = dataTable(page);

			const text = await table.row(0).cell(0);

			expect(text).toBe('header header');
			expect(await table.hasRow(text, 0)).toBe(true);
			expect(await table.hasRow(/^header header$/, 0)).toBe(true);
			expect(await table.hasRow('headerheader', 0)).toBe(false);
		});
	});

	test.describe('a table read before it renders', () => {
		test('waits for a table rendered late to find a row in a named column', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			await renderLate(page);
			const table = dataTable(page);

			expect(await table.columnHeaders()).toEqual([]);
			expect(await table.hasRow('Header 2', 'Header')).toBe(false);
			expect(await (await table.findRow('Header 2', 'Header')).cell('Cell')).toBe('cell 2');
		});

		test('polls the readers of a table rendered late, and waits for it to act', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { selectable: true, sort: 'ascending' });
			await renderLate(page);
			const table = dataTable(page);

			await expect.poll(() => table.sortDirection(1)).toBe('ascending');
			await renderLate(page);
			await expect.poll(() => table.columnValues(1)).toEqual(['cell', 'cell']);
			await renderLate(page);
			await table.selectAll();
			expect(await table.selectAllState()).toBe('all');
			await renderLate(page);
			await table.sortBy(1, 'descending');
			expect(await table.sortDirection(1)).toBe('descending');
		});

		test('reads a table that has not rendered as empty, rather than throwing', async ({ page }) => {
			await page.goto(storyPath(DATA_TABLE_REORDER_STORY));
			const table = dataTable(page);

			// Each poll reads whatever is there: nothing at first, then the table.
			await expect.poll(() => table.columnValues('Header')).toEqual(['Header 1', 'Header 2', 'Header 3']);
		});

		test('polls a sort direction from before the table renders', async ({ page }) => {
			await page.goto(storyPath(DATA_TABLE_STORY, { sort: 'ascending' }));

			await expect.poll(() => dataTable(page).sortDirection(1)).toBe('ascending');
		});

		test('waits for the table to render before checking the select-all checkbox', async ({ page }) => {
			await page.goto(storyPath(DATA_TABLE_STORY, { selectable: true }));
			const table = dataTable(page);

			await table.selectAll();

			expect(await table.selectAllState()).toBe('all');
		});
	});

	test.describe('a table nested in a cell', () => {
		test('keeps the rows of a table nested in a cell out of its own', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			const table = dataTable(page);
			await expect.poll(() => table.rowCount()).toBe(3);
			// No story has it, so it is built here: a detail table, with its own head, body and foot, in a body cell.
			await table.row(0).locator.evaluate((row) => {
				const nested = document.createElement('table');
				nested.innerHTML = '<thead><tr><th>Detail</th></tr></thead><tbody><tr><td>inner</td></tr><tr><td>Header 2</td></tr></tbody><tfoot><tr><td>total</td></tr></tfoot>';
				row.querySelector(':scope > :last-child')?.append(nested);
			});

			expect(await table.rowCount()).toBe(3);
			expect(await table.footRowCount()).toBe(0);
			expect(await table.columnValues('Header')).toEqual(['Header 1', 'Header 2', 'Header 3']);
			expect(await table.hasRow('inner')).toBe(false);
			expect(await (await table.findRow('Header 2')).cell('Cell')).toBe('cell 2');
		});
	});

	test.describe('a table without a head row', () => {
		test('reaches its columns by index among the row data cells', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY);
			const table = dataTable(page);
			await expect.poll(() => table.rowCount()).toBe(3);
			await page.locator('lu-data-table thead').evaluate((head) => head.remove());

			expect(await table.columnHeaders()).toEqual([]);
			expect(await table.columnValues(1)).toEqual(['cell 1', 'cell 2', 'cell 3']);
			expect(await table.hasRow('cell 2', 1)).toBe(true);
			expect(await (await table.findRow('cell 3', 1)).cell(0)).toBe('Header 3');
			await expect(table.columnValues(2)).rejects.toThrow(/no column at index 2: it has 2 data column/);
			await expect(table.columnValues('Header')).rejects.toThrow(/no column header/);
		});
	});

	test.describe('foot, empty state and groups', () => {
		test('reads the foot rows apart from the body', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { tfoot: true });
			const table = dataTable(page);

			await expect.poll(() => table.footRowCount()).toBe(1);
			expect(await table.footRow(0).values()).toEqual(['header', 'cell']);
			expect(await table.rowCount()).toBe(2);
		});

		test('reports the empty state', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { empty: true });
			const table = dataTable(page);

			await expect.poll(() => table.isEmpty()).toBe(true);
			expect(await table.rowCount()).toBe(0);
			expect(await table.records()).toEqual([]);
			await expect(table.sortBy(1, 'ascending')).rejects.toThrow(/empty/);
		});

		test('reports a table that is not empty', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY);
			const table = dataTable(page);
			await expect.poll(() => table.rowCount()).toBe(2);

			expect(await table.isEmpty()).toBe(false);
		});

		test('leaves the group heading row out of the body rows', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { group: true, expanded: true });

			await expect.poll(() => dataTable(page).rowCount()).toBe(2);
		});

		test('does not count the rows of a collapsed group', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { group: true });
			await page.getByRole('button', { expanded: false }).waitFor();

			expect(await dataTable(page).rowCount()).toBe(0);
		});
	});

	test.describe('sort', () => {
		test('reads which columns sort, and how', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { sort: 'none' });
			const table = dataTable(page);

			await expect.poll(() => table.isSortable(1)).toBe(true);
			expect(await table.sortDirection(1)).toBe('none');
			expect(await table.isSortable(0)).toBe(false);
			expect(await table.sortDirection(0)).toBeNull();
		});

		test('sorts a column in each direction', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { sort: 'none' });
			const table = dataTable(page);
			await expect.poll(() => table.isSortable(1)).toBe(true);

			await table.sortBy(1, 'ascending');
			expect(await table.sortDirection(1)).toBe('ascending');

			await table.sortBy(1, 'descending');
			expect(await table.sortDirection(1)).toBe('descending');

			await table.sortBy(1, 'none');
			expect(await table.sortDirection(1)).toBe('none');

			await table.sortBy(1, 'none');
			expect(await table.sortDirection(1)).toBe('none');
		});

		test('goes round the cycle to reach a direction behind the current one', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { sort: 'descending' });
			const table = dataTable(page);
			await expect.poll(() => table.sortDirection(1)).toBe('descending');

			await table.sortBy(1, 'ascending');

			expect(await table.sortDirection(1)).toBe('ascending');
		});

		test('follows a header whose application skips a direction', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { sort: 'descending' });
			const table = dataTable(page);
			await expect.poll(() => table.sortDirection(1)).toBe('descending');
			// No story binds `sort`, so it is built here: an application that only sorts both ways
			// takes the header from descending straight back to ascending, never announcing none.
			await table.locator.evaluate((host) => {
				const header = host.querySelector('thead tr > :nth-child(2)');
				header?.querySelector('button')?.addEventListener(
					'click',
					(event) => {
						if (header.getAttribute('aria-sort') === 'descending') {
							event.stopImmediatePropagation();
							header.setAttribute('aria-sort', 'ascending');
						}
					},
					{ capture: true },
				);
			});

			await table.sortBy(1, 'ascending', { timeout: 1_000 });

			expect(await table.sortDirection(1)).toBe('ascending');
		});

		test('reports a header that does not change when clicked', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { sort: 'none' });
			const table = dataTable(page);
			await expect.poll(() => table.sortDirection(1)).toBe('none');
			await table.locator.evaluate((host) => {
				host.querySelector('thead tr > :nth-child(2) button')?.addEventListener('click', (event) => event.stopImmediatePropagation(), { capture: true });
			});

			await expect(table.sortBy(1, 'ascending', { timeout: 300 })).rejects.toThrow(/still announces the "none" sort/);
		});

		test('refuses to sort a column that does not sort', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY);
			const table = dataTable(page);
			await expect.poll(() => table.rowCount()).toBe(2);

			await expect(table.sortBy(0, 'ascending')).rejects.toThrow(/not sortable/);
		});
	});

	test.describe('selection', () => {
		test('reports a row that cannot be selected', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY);
			const row = dataTable(page).row(0);

			expect(await row.isSelectable()).toBe(false);
			expect(await row.isSelected()).toBe(false);
			await expect(row.select()).rejects.toThrow(/no selection checkbox/);
		});

		test('selects and deselects a row', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { selectable: true });
			const row = dataTable(page).row(0);
			expect(await row.isSelectable()).toBe(true);
			expect(await row.isSelected()).toBe(false);

			await row.select();
			expect(await row.isSelected()).toBe(true);

			await row.select();
			expect(await row.isSelected()).toBe(true);

			await row.deselect();
			expect(await row.isSelected()).toBe(false);
		});

		test('refuses a row whose selection is disabled, without waiting', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { selectable: true, selected: true, disabled: true });
			const table = dataTable(page);
			const row = table.row(1);

			await expect.poll(() => row.isSelected()).toBe(true);
			expect(await row.isSelectionDisabled()).toBe(true);
			const started = Date.now();
			await expect(row.deselect()).rejects.toThrow(/disabled/);
			expect(Date.now() - started).toBeLessThan(5_000);

			expect(await table.row(0).isSelectionDisabled()).toBe(false);
		});

		test('never takes a checkbox of a data cell for the selection one', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { selectable: true });
			const row = dataTable(page).row(0);
			await expect.poll(() => row.isSelectable()).toBe(true);
			// No story has it, so it is built here: a row given no `selectedLabel` keeps its empty
			// selection cell, and the consumer put a checkbox of its own in a data cell.
			await row.locator.evaluate((element) => {
				element.querySelector(':scope > :first-child')?.replaceChildren();
				const checkbox = document.createElement('input');
				checkbox.type = 'checkbox';
				checkbox.setAttribute('aria-label', 'Consumer checkbox');
				element.querySelector(':scope > :last-child')?.append(checkbox);
			});

			expect(await row.isSelectable()).toBe(false);
			await expect(row.select()).rejects.toThrow(/no selection checkbox/);
			await expect(row.locator.getByRole('checkbox', { name: 'Consumer checkbox' })).not.toBeChecked();
		});

		test('selects the row found by its text, past the drag column', async ({ page }) => {
			await openStory(page, DATA_TABLE_REORDER_STORY, { selectable: true });
			const table = dataTable(page);

			await (await table.findRow('Header 2')).select();

			expect(await table.row(1).isSelected()).toBe(true);
			expect(await table.row(0).isSelected()).toBe(false);
			expect(await table.row(2).isSelected()).toBe(false);
		});

		test('reads the partial state the select-all checkbox announces', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { selectable: true, mixed: true });

			await expect.poll(() => dataTable(page).selectAllState()).toBe('some');
		});

		test('checks and unchecks the select-all checkbox', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { selectable: true });
			const table = dataTable(page);
			await expect.poll(() => table.selectAllState()).toBe('none');

			await table.selectAll();
			expect(await table.selectAllState()).toBe('all');

			await table.deselectAll();
			expect(await table.selectAllState()).toBe('none');
		});

		test('reports a table without a select-all checkbox', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY);
			const table = dataTable(page);
			await expect.poll(() => table.rowCount()).toBe(2);
			expect(await table.selectAllState()).toBeNull();
			await expect(table.selectAll()).rejects.toThrow(/no selection checkbox/);

			await openStory(page, DATA_TABLE_REORDER_STORY, { selectable: true });
			await expect.poll(() => table.rowCount()).toBe(3);
			expect(await table.selectAllState()).toBeNull();
		});
	});

	test.describe('a row as a scope', () => {
		test('reaches a field of one row', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { editable: true });
			const table = dataTable(page);

			await table.row(1).locator.getByLabel('Label').fill('typed');

			await expect(page.locator('pr-story-model-display')).toContainText('typed');
			await expect(table.row(0).locator.getByLabel('Label')).toHaveCount(0);
		});

		test('reaches the actions of one row', async ({ page }) => {
			await openStory(page, DATA_TABLE_STORY, { actions: true });
			const table = dataTable(page);

			await expect(table.row(0).locator.getByRole('button', { name: 'Edit' })).toBeVisible();
			await expect(table.row(1).locator.getByRole('button', { name: 'Edit' })).toHaveCount(0);
		});
	});

	test('finds a data table by its test id', async ({ page }) => {
		await openStory(page, DATA_TABLE_STORY);
		await page.locator('lu-data-table').evaluate((host) => host.setAttribute('data-testid', 'employees'));

		await expect.poll(() => LuDataTableHarness.byTestId(page, 'employees').rowCount()).toBe(2);
	});
});
