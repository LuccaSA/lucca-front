import type { Locator } from '@playwright/test';
import { LuHarness } from '../core/harness.js';
import type { LuHarnessScope, LuHarnessText } from '../core/scope.js';
import { locateByTestId } from '../select/locate.js';
import { dataColumnCount, dataHeaders, dataValues, type LuDataTableColumn, type LuDataTableSnapshot, type LuDataTableSort, resolveColumn, snapshotRows, toRecord } from './columns.js';
import { LuDataTableRowHarness } from './row.harness.js';
import { SELECTION_CELL_SELECTOR, setSelected } from './selection.js';
import { queryRows, ROW_STAMP_ATTRIBUTE, type RowQueryResult, toColumnQuery, toTextQuery } from './table-query.js';

const HOST_SELECTOR = 'lu-data-table';

/**
 * How long an action waits for the table to render what it needs — a row holding a text, a column
 * header —, unless given a `timeout`: the default of `expect.poll`.
 */
const DEFAULT_TIMEOUT = 5_000;

/** How often an action looks at the table again while it waits for it. */
const POLL_INTERVAL = 100;

/** How many clicks `sortBy` makes on a header at most: the component's own cycle has three states. */
const MAX_SORT_CLICKS = 3;

/**
 * A heading row of a group of rows. Nothing accessible tells it apart from a data row: it is a
 * plain row whose one cell spans the table, and its disclosure button could as well be a menu in a
 * data row. Its class is all there is.
 */
const GROUP_ROW_SELECTOR = '.mod-group';

/**
 * The rows of a row group of the table itself: its `tr` children, or those of a wrapper component
 * right under it laid out with `display: contents`. Bounded to those two levels, so that the rows
 * of a table nested in a cell are never taken for the table's own. Row groups and rows are told
 * apart by tag: `thead`, `tbody` and `tfoot` all take the `rowgroup` role.
 */
function ownRowsOf(section: 'tbody' | 'tfoot'): string {
	return `:scope > ${section} > tr, :scope > ${section} > :not(tr) > tr`;
}

/** Options of the actions that wait for the table to render what they need. */
export interface LuDataTableWaitOptions {
	/** How long to wait, in milliseconds; 5 seconds by default, like `expect.poll`. */
	timeout?: number;
}

/**
 * A `lu-data-table`: column headers, body rows read as text, sortable columns and selectable rows.
 *
 * Columns are mapped by position: a row's cells line up with the head row's, the drag and
 * selection cells left out. A column is named by its whole header text, a `RegExp`, or its
 * zero-based index among the data columns — the index being what reaches a column whose header is
 * shared or empty, or a column of a table without a head row.
 *
 * Every reader returns a snapshot, and reads a table that has not rendered yet as empty rather than
 * throwing, so wait on it with `expect.poll`:
 *
 * ```ts
 * const table = LuDataTableHarness.byTestId(page, 'employees');
 * await expect.poll(() => table.columnValues('Name')).toEqual(['Alice', 'Bob']);
 * ```
 */
export class LuDataTableHarness extends LuHarness {
	protected constructor(host: Locator) {
		super(host);
	}

	/** Finds a data table by a `data-testid` carried by the `lu-data-table` element itself. */
	static byTestId(scope: LuHarnessScope, testId: string): LuDataTableHarness {
		return new LuDataTableHarness(locateByTestId(scope, HOST_SELECTOR, testId));
	}

	/**
	 * Wraps a data table located by other means.
	 *
	 * A data table cannot be given an accessible name today, so there is no `byLabel`: a table alone
	 * in its section is reached as `LuDataTableHarness.from(section.locator('lu-data-table'))`.
	 */
	static from(host: Locator): LuDataTableHarness {
		return new LuDataTableHarness(host);
	}

	/**
	 * The header text of each data column, in display order. The drag and selection columns are left
	 * out; a column with an empty header reads `''`. Empty when the table has no head row, or has not
	 * rendered yet.
	 */
	async columnHeaders(): Promise<string[]> {
		return dataHeaders(await this.#headSnapshot());
	}

	/**
	 * How many body rows the user sees: head and foot rows, group heading rows, the rows of a
	 * collapsed group and those of a table nested in a cell are left out, and an empty table has none.
	 */
	async rowCount(): Promise<number> {
		return this.#bodyRows().count();
	}

	/** The body row at a zero-based position among the ones `rowCount()` counts. */
	row(index: number): LuDataTableRowHarness {
		return new LuDataTableRowHarness(this.#bodyRows().nth(index));
	}

	/** Every body row currently rendered, in display order. */
	async rows(): Promise<LuDataTableRowHarness[]> {
		const rows = await this.#bodyRows().all();
		return rows.map((row) => new LuDataTableRowHarness(row));
	}

	/**
	 * Waits for the one body row holding a data cell that reads as `text`, in any column or only in
	 * `column`, and returns it. A string must be the cell's whole text and a `RegExp` is tested as it
	 * is, both against the text `cell()` returns: a text read off a row always finds it back, a line
	 * break included.
	 *
	 * The row found is the one followed from then on, through a sort or a change of its text, for as
	 * long as the table keeps its element. Throws at once when several rows hold the text. Once
	 * `timeout` has run out with no row holding it, throws why: no such row, or a `column` naming no
	 * header or several. To know whether a row is there without waiting, ask `hasRow()`.
	 *
	 * The drag and selection cells are never matched, so the selection checkbox's hidden label does
	 * not find every row.
	 */
	async findRow(text: LuHarnessText, column?: LuDataTableColumn, options: LuDataTableWaitOptions = {}): Promise<LuDataTableRowHarness> {
		const deadline = Date.now() + (options.timeout ?? DEFAULT_TIMEOUT);
		for (;;) {
			const result = await this.#queryRows(text, column, ROW_STAMP_ATTRIBUTE);
			if (result.matches.length > 1) {
				throw new Error(`${result.matches.length} body rows of the data table hold ${describeText(text)}, at positions ${result.matches.join(', ')}: name a column, or a text only one row holds.`);
			}
			if (result.uid !== null) {
				return new LuDataTableRowHarness(this.#bodyRows().and(this.host.locator(`[${ROW_STAMP_ATTRIBUTE}="${result.uid}"]`)));
			}
			if (Date.now() >= deadline) {
				if (result.rows.length > 0 && column !== undefined) {
					// Names the column's headers when it is the column that is wrong.
					resolveColumn(dataHeaders(result), column, dataColumnCount(result));
				}
				throw new Error(`No body row of the data table holds ${describeText(text)}${column === undefined ? '' : ` in column ${describeColumn(column)}`}.`);
			}
			await this.page.waitForTimeout(POLL_INTERVAL);
		}
	}

	/**
	 * Whether at least one body row holds a data cell that reads as `text`, in any column or only in
	 * `column`, by the same rule as `findRow()`. `false` while the table has no body row. Throws when
	 * `column` names no header or several.
	 */
	async hasRow(text: LuHarnessText, column?: LuDataTableColumn): Promise<boolean> {
		const result = await this.#queryRows(text, column, null);
		if (result.rows.length > 0 && column !== undefined) {
			resolveColumn(dataHeaders(result), column, dataColumnCount(result));
		}
		return result.matches.length > 0;
	}

	/**
	 * Every body row as `{ [columnHeader]: cellText }`, in display order, read in one go. Throws when
	 * two column headers have the same text: read such a table with `columnValues()` by index.
	 */
	async records(): Promise<Record<string, string>[]> {
		const snapshot = await this.#bodySnapshot();
		const headers = dataHeaders(snapshot);
		return snapshot.rows.map((cells) => toRecord(headers, dataValues(cells, snapshot.structural)));
	}

	/**
	 * The text of one column's cell in every body row, in display order. Empty while the table has
	 * not rendered; throws when `column` names no header or several once it has.
	 */
	async columnValues(column: LuDataTableColumn): Promise<string[]> {
		const snapshot = await this.#bodySnapshot();
		if (snapshot.rows.length === 0) {
			// Still checks the column against the head, so that a wrong name does not read as an empty column.
			const head = await this.#headSnapshot();
			if (head.head.length > 0) {
				resolveColumn(dataHeaders(head), column);
			}
			return [];
		}
		const index = resolveColumn(dataHeaders(snapshot), column, dataColumnCount(snapshot));
		return snapshot.rows.map((cells) => dataValues(cells, snapshot.structural)[index] ?? '');
	}

	/** How many rows the foot of the table holds. */
	async footRowCount(): Promise<number> {
		return this.#footRows().count();
	}

	/** The foot row at a zero-based position, read with the same columns as the body rows. */
	footRow(index: number): LuDataTableRowHarness {
		return new LuDataTableRowHarness(this.#footRows().nth(index));
	}

	/**
	 * Whether the table announces its empty state, which its `empty` input does: the table then
	 * stops being a table for assistive technologies, and its head becomes inert. It is not "has no
	 * rows" — ask `rowCount()` for that. The empty state's own content is reached through `locator`.
	 */
	async isEmpty(): Promise<boolean> {
		return (await this.#table().getAttribute('role')) === 'presentation';
	}

	/** Whether a column sorts, which its header announces through `aria-sort` once given a `sort`. */
	async isSortable(column: LuDataTableColumn): Promise<boolean> {
		return (await this.sortDirection(column)) !== null;
	}

	/**
	 * How a column is sorted, as its header announces it; `null` when the column does not sort, or
	 * while the head row has not rendered. Throws when `column` names no header or several.
	 */
	async sortDirection(column: LuDataTableColumn): Promise<LuDataTableSort | null> {
		const snapshot = await this.#headSnapshot();
		if (snapshot.head.length === 0) {
			return null;
		}
		const position = snapshot.structural + resolveColumn(dataHeaders(snapshot), column);
		return (await this.#headRow()
			.locator(`:scope > :nth-child(${position + 1})`)
			.getAttribute('aria-sort')) as LuDataTableSort | null;
	}

	/**
	 * Clicks a column's header until it announces `direction`. Waits for the header to render first,
	 * then, after each click, for its `aria-sort` to change, and reads it again: the component goes
	 * from none to ascending to descending and round, but an application that binds `sort` decides
	 * what comes next — one that only sorts both ways skips `'none'`. Does nothing when the column
	 * already is in that direction.
	 *
	 * Throws when the column does not sort, when its header does not change after a click, when it
	 * never reaches `direction`, or when the table is empty, its head being inert then.
	 *
	 * Reordering the rows is the application's job, in whatever `sortChange` is wired to: wait on the
	 * rows, not on this call.
	 */
	async sortBy(column: LuDataTableColumn, direction: LuDataTableSort, options: LuDataTableWaitOptions = {}): Promise<void> {
		const timeout = options.timeout ?? DEFAULT_TIMEOUT;
		if (await this.isEmpty()) {
			throw new Error('The data table is empty: its head is inert, and no column can be sorted.');
		}
		const position = await this.#waitForColumn(column, timeout);
		const header = this.#headRow().locator(`:scope > :nth-child(${position + 1})`);
		for (let clicks = 0; clicks < MAX_SORT_CLICKS; clicks++) {
			const current = (await header.getAttribute('aria-sort')) as LuDataTableSort | null;
			if (current === null) {
				throw new Error('This column of the data table is not sortable: its header has no `sort`.');
			}
			if (current === direction) {
				return;
			}
			await header.getByRole('button').click();
			try {
				await header.and(this.host.locator(`:not([aria-sort="${current}"])`)).waitFor({ timeout });
			} catch (error) {
				if (error instanceof Error && error.name === 'TimeoutError') {
					throw new Error(`The column header still announces the "${current}" sort after a click.`);
				}
				throw error;
			}
		}
		if ((await header.getAttribute('aria-sort')) !== direction) {
			throw new Error(`The column header never announced the "${direction}" sort in ${MAX_SORT_CLICKS} clicks.`);
		}
	}

	/**
	 * How much of the rows the head row's select-all checkbox announces as selected: `'some'` when it
	 * is mixed, which the consumer's `mixed` input decides and which wins over its checked state;
	 * `'all'` or `'none'` otherwise. `null` when the head row has no such checkbox — the table is not
	 * `selectable`, or the head row has no `selectedLabel` — or has not rendered yet.
	 */
	async selectAllState(): Promise<'none' | 'some' | 'all' | null> {
		const checkbox = this.#selectAllCheckbox();
		if ((await checkbox.count()) === 0) {
			return null;
		}
		if ((await checkbox.getAttribute('aria-checked')) === 'mixed') {
			return 'some';
		}
		return (await checkbox.isChecked()) ? 'all' : 'none';
	}

	/**
	 * Checks the head row's select-all checkbox, doing nothing when it already is checked. Waits for
	 * the table to render a row first; throws when it has no such checkbox, or it is disabled.
	 *
	 * What it does to the rows is the consumer's wiring, and so is a mixed state: wait on the rows'
	 * own `isSelected()` rather than on this call.
	 */
	async selectAll(options: LuDataTableWaitOptions = {}): Promise<void> {
		await this.#waitForRendered(options.timeout ?? DEFAULT_TIMEOUT);
		await setSelected(this.#selectAllCheckbox(), true, 'The head row');
	}

	/** Unchecks the head row's select-all checkbox, with the same contract as `selectAll()`. */
	async deselectAll(options: LuDataTableWaitOptions = {}): Promise<void> {
		await this.#waitForRendered(options.timeout ?? DEFAULT_TIMEOUT);
		await setSelected(this.#selectAllCheckbox(), false, 'The head row');
	}

	/**
	 * The table element itself, found by its tag: in the empty state it takes the `presentation`
	 * role, which `getByRole('table')` would miss. The first one, so a table nested in a cell is not.
	 */
	#table(): Locator {
		return this.host.locator('table').first();
	}

	/**
	 * The head row. `thead`, `tbody` and `tfoot` all take the `rowgroup` role, and the head is inert in
	 * the empty state: their tags, which are the component's own selectors, are what tells them apart.
	 */
	#headRow(): Locator {
		return this.#table().locator(':scope > thead > tr').first();
	}

	/**
	 * The body rows: the table's own rows (see {@link ownRowsOf}) that are rows to `getByRole` too. Rows
	 * hidden by a collapsed group are not, and nor is any row of an empty table, its `presentation`
	 * role spreading to them.
	 */
	#bodyRows(): Locator {
		return this.#table()
			.locator(ownRowsOf('tbody'))
			.and(this.host.getByRole('row'))
			.and(this.host.locator(`:not(${GROUP_ROW_SELECTOR})`));
	}

	/** The foot rows, by the same rule as the body rows. */
	#footRows(): Locator {
		return this.#table().locator(ownRowsOf('tfoot')).and(this.host.getByRole('row'));
	}

	/** Reads the body rows and finds the ones holding `text`, in the page and in one go. */
	#queryRows(text: LuHarnessText, column: LuDataTableColumn | undefined, stamp: string | null): Promise<RowQueryResult> {
		return this.#bodyRows().evaluateAll(queryRows, { text: toTextQuery(text), column: column === undefined ? null : toColumnQuery(column), stamp });
	}

	/**
	 * Waits for the head row to name `column`, and returns the position of its cell among a row's
	 * cells, the drag and selection cells included. Once `timeout` has run out, throws why it does not:
	 * no head row, or a column naming no header or several.
	 */
	async #waitForColumn(column: LuDataTableColumn, timeout: number): Promise<number> {
		const deadline = Date.now() + timeout;
		for (;;) {
			const snapshot = await this.#headSnapshot();
			try {
				if (snapshot.head.length === 0) {
					throw new Error('The data table has no head row to find a column header in.');
				}
				return snapshot.structural + resolveColumn(dataHeaders(snapshot), column);
			} catch (error) {
				if (Date.now() >= deadline) {
					throw error;
				}
			}
			await this.page.waitForTimeout(POLL_INTERVAL);
		}
	}

	/** Waits for the table to render a head row or a body row, and throws once `timeout` has run out. */
	async #waitForRendered(timeout: number): Promise<void> {
		const deadline = Date.now() + timeout;
		while ((await this.#headRow().count()) === 0 && (await this.#bodyRows().count()) === 0) {
			if (Date.now() >= deadline) {
				throw new Error('The data table rendered neither a head row nor a body row.');
			}
			await this.page.waitForTimeout(POLL_INTERVAL);
		}
	}

	/** The head row, read without waiting for it: a table may have none, or not have rendered yet. */
	async #headSnapshot(): Promise<LuDataTableSnapshot> {
		return this.#headRow().evaluateAll(snapshotRows);
	}

	/** Every body row and the head row, read in one go so that the two never come from two renders. */
	async #bodySnapshot(): Promise<LuDataTableSnapshot> {
		return this.#bodyRows().evaluateAll(snapshotRows);
	}

	#selectAllCheckbox(): Locator {
		return this.#headRow().locator(SELECTION_CELL_SELECTOR).getByRole('checkbox');
	}
}

function describeText(text: LuHarnessText): string {
	return text instanceof RegExp ? String(text) : `"${text}"`;
}

function describeColumn(column: LuDataTableColumn): string {
	return typeof column === 'number' ? String(column) : describeText(column);
}
