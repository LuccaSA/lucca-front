import { type LuHarnessText, matchesExactText } from '../core/scope.js';

/**
 * A column of a data table: its header text, matched on the whole text the way an option is
 * (a `RegExp` is tested as it is), or its zero-based index among the data columns.
 *
 * An index is what reaches a column whose header is shared with another one, or has no text.
 */
export type LuDataTableColumn = LuHarnessText | number;

/** The three states a sortable column header cycles through, as `aria-sort` announces them. */
export type LuDataTableSort = 'none' | 'ascending' | 'descending';

/**
 * What one read of the page hands back: the texts of the head row's cells and of each row's cells,
 * every cell included, plus how many of them lead the row without holding data.
 */
export interface LuDataTableSnapshot {
	/** The text of every cell of the head row, in markup order; empty without a head row. */
	head: string[];
	/** The text of every cell of each row read, in markup order. */
	rows: string[][];
	/** How many cells lead every row before the data ones: the drag cell, then the selection cell. */
	structural: number;
}

/** Whitespace collapsed and trimmed, which is how a cell is read. */
export function normalizeWhitespace(text: string): string {
	return text.replace(/\s+/g, ' ').trim();
}

/** The data columns' header texts: the head row's cells past the structural ones. */
export function dataHeaders(snapshot: Pick<LuDataTableSnapshot, 'head' | 'structural'>): string[] {
	return snapshot.head.slice(snapshot.structural).map(normalizeWhitespace);
}

/** The data cells' texts of one row, aligned with {@link dataHeaders}. */
export function dataValues(cells: readonly string[], structural: number): string[] {
	return cells.slice(structural).map(normalizeWhitespace);
}

/**
 * How many data columns a column index is checked against: the data headers, or, in a table without
 * a head row, the first row's data cells.
 */
export function dataColumnCount(snapshot: LuDataTableSnapshot): number {
	return snapshot.head.length > 0 ? snapshot.head.length - snapshot.structural : Math.max(0, (snapshot.rows[0]?.length ?? 0) - snapshot.structural);
}

/**
 * The zero-based index of a column among the data columns. Throws when the column matches no
 * header, or several, rather than reading the wrong one.
 *
 * An index is checked against `columnCount`, the data headers' count by default: a table without a
 * head row passes its row's count of data cells instead, so that its columns are still reached by
 * index.
 */
export function resolveColumn(headers: readonly string[], column: LuDataTableColumn, columnCount = headers.length): number {
	if (typeof column === 'number') {
		if (!Number.isInteger(column) || column < 0 || column >= columnCount) {
			throw new Error(`The data table has no column at index ${column}: it has ${columnCount} data column(s).`);
		}
		return column;
	}
	if (headers.length === 0) {
		throw new Error(`The data table has no column header to match ${describeColumn(column)} against.`);
	}
	const matches = headers.flatMap((header, index) => (matchesExactText(header, column) ? [index] : []));
	if (matches.length === 0) {
		throw new Error(`No column header of the data table matches ${describeColumn(column)}. Its columns are ${headers.map((header) => `"${header}"`).join(', ')}.`);
	}
	if (matches.length > 1) {
		throw new Error(`Several column headers of the data table match ${describeColumn(column)}, at indexes ${matches.join(', ')}: give the column by its index instead.`);
	}
	return matches[0] as number;
}

/**
 * A row as `{ [columnHeader]: cellText }`. Throws when two headers have the same text, which would
 * otherwise make one cell silently overwrite the other.
 */
export function toRecord(headers: readonly string[], values: readonly string[]): Record<string, string> {
	const record: Record<string, string> = {};
	for (const [index, header] of headers.entries()) {
		if (Object.hasOwn(record, header)) {
			throw new Error(`Two column headers of the data table have the same text, "${header}": read the row with values(), or a column by its index.`);
		}
		record[header] = values[index] ?? '';
	}
	return record;
}

function describeColumn(column: LuHarnessText): string {
	return column instanceof RegExp ? String(column) : `"${column}"`;
}

/**
 * Reads the given rows and the head row of their table, in the page and in one go, so that a read
 * never mixes two renders. Handed to `evaluate` / `evaluateAll`, so it must not use anything from
 * its module.
 *
 * A row's cells are its `td` and `th` children, in markup order: the head row and the body rows
 * are rendered from the same template, so the cell at a position sits in the same column in all of
 * them, the drag and selection cells included. The table puts `mod-draggable` and `mod-selectable`
 * on every row it renders those two cells in, and nothing accessible tells them apart from data
 * cells, hence the classes.
 */
export function snapshotRows(rowOrRows: Element | Element[]): LuDataTableSnapshot {
	const rows = Array.isArray(rowOrRows) ? rowOrRows : [rowOrRows];
	const cellsOf = (row: Element | null | undefined): Element[] => Array.from(row?.children ?? []).filter((cell) => cell.tagName === 'TD' || cell.tagName === 'TH');
	// `innerText` is what the user reads: a `<br>` breaks a line, hidden content is left out.
	const textOf = (cell: Element): string => (cell instanceof HTMLElement ? cell.innerText : (cell.textContent ?? ''));
	const firstRow = rows[0];
	const headRow = firstRow?.closest('table')?.tHead?.querySelector('tr') ?? null;
	const reference = headRow ?? firstRow;
	const structural = reference ? Number(reference.classList.contains('mod-draggable')) + Number(reference.classList.contains('mod-selectable')) : 0;
	return {
		head: cellsOf(headRow).map(textOf),
		rows: rows.map((row) => cellsOf(row).map(textOf)),
		structural,
	};
}
