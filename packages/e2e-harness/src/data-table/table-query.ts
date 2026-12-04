import type { LuHarnessText } from '../core/scope.ts';
import type { LuDataTableColumn, LuDataTableSnapshot } from './columns.ts';

/**
 * The attribute `findRow()` stamps the row it found with, so that the harness it returns stays on
 * that very row — through a sort, say — rather than on whichever row sits at its position or holds
 * the text by then. Nothing of the component identifies a row, hence an attribute of the harness's
 * own, as the toast harness does.
 */
export const ROW_STAMP_ATTRIBUTE = 'data-lu-harness-row';

/** A text to match, in a form that can cross into the page. */
export type TextQuery = { kind: 'string'; text: string } | { kind: 'regexp'; source: string; flags: string };

/** A column to look in, in a form that can cross into the page. */
export type ColumnQuery = { kind: 'index'; index: number } | TextQuery;

/** What {@link queryRows} looks for among the rows it is handed. */
export interface RowQuery {
	/** The text a data cell of the row must read as. */
	text: TextQuery;
	/** The one column to look in; every data column when `null`. */
	column: ColumnQuery | null;
	/** The attribute to stamp the row found with, when it is the only one; nothing is stamped when `null`. */
	stamp: string | null;
}

/** The rows read, and which of them hold the text asked for. */
export interface RowQueryResult extends LuDataTableSnapshot {
	/** The positions, among the rows read, of the rows holding the text. */
	matches: number[];
	/** The stamp of the one row found, when asked to stamp it. */
	uid: string | null;
}

/** Puts a text matcher in a form that can be handed to the page. */
export function toTextQuery(text: LuHarnessText): TextQuery {
	return text instanceof RegExp ? { kind: 'regexp', source: text.source, flags: text.flags } : { kind: 'string', text };
}

/** Puts a column in a form that can be handed to the page. */
export function toColumnQuery(column: LuDataTableColumn): ColumnQuery {
	return typeof column === 'number' ? { kind: 'index', index: column } : toTextQuery(column);
}

/**
 * Reads the given body rows and the head row of their table, and finds the rows holding a data cell
 * that reads as the text asked for — in the page and in one go. Handed to `evaluateAll` over the
 * harness's body rows, so it must not use anything from its module.
 *
 * A cell is matched on the very text the readers return: its `innerText`, where a `<br>` breaks a
 * line and hidden content is left out, with whitespace collapsed and trimmed. A string must equal
 * it, whitespace collapsed, and a `RegExp` is tested against it — the rule of `matchesExactText`,
 * applied to that text rather than to the markup's `textContent`, which `hasText` would read.
 *
 * A column named by its header is looked for the same way, among the data headers. When it names
 * no header or several, no row is found: the caller reports why with `resolveColumn`. The drag and
 * selection cells are told apart by the `mod-draggable` and `mod-selectable` classes the table puts
 * on every row that has them: nothing accessible marks them.
 */
export function queryRows(rows: Element[], query: RowQuery): RowQueryResult {
	const normalize = (text: string): string => text.replace(/\s+/g, ' ').trim();
	const matcher = (asked: TextQuery): ((text: string) => boolean) => {
		if (asked.kind === 'string') {
			const expected = normalize(asked.text);
			return (text) => text === expected;
		}
		// Without its global and sticky flags, a `RegExp` does not carry a position from one test to the next.
		const pattern = new RegExp(asked.source, asked.flags.replace(/[gy]/g, ''));
		return (text) => pattern.test(text);
	};
	const cellsOf = (row: Element | null | undefined): Element[] => Array.from(row?.children ?? []).filter((cell) => cell.tagName === 'TD' || cell.tagName === 'TH');
	const textOf = (cell: Element): string => (cell instanceof HTMLElement ? cell.innerText : (cell.textContent ?? ''));

	const firstRow = rows[0];
	const headRow = firstRow?.closest('table')?.tHead?.querySelector('tr') ?? null;
	const reference = headRow ?? firstRow;
	const structural = reference ? Number(reference.classList.contains('mod-draggable')) + Number(reference.classList.contains('mod-selectable')) : 0;
	const head = cellsOf(headRow).map(textOf);
	const rowTexts = rows.map((row) => cellsOf(row).map(textOf));

	let columnIndex: number | null = null;
	let columnMissing = false;
	if (query.column?.kind === 'index') {
		columnIndex = query.column.index;
	} else if (query.column) {
		const test = matcher(query.column);
		const found = head
			.slice(structural)
			.map(normalize)
			.flatMap((header, index) => (test(header) ? [index] : []));
		columnIndex = found.length === 1 ? (found[0] as number) : null;
		columnMissing = found.length !== 1;
	}

	const matches: number[] = [];
	if (!columnMissing) {
		const test = matcher(query.text);
		rowTexts.forEach((cells, index) => {
			const data = cells.slice(structural).map(normalize);
			const candidates = columnIndex === null ? data : data.slice(columnIndex, columnIndex + 1);
			if (candidates.some(test)) {
				matches.push(index);
			}
		});
	}

	let uid: string | null = null;
	const found = matches.length === 1 ? rows[matches[0] as number] : undefined;
	if (query.stamp && found) {
		uid = found.getAttribute(query.stamp) ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
		found.setAttribute(query.stamp, uid);
	}

	return { head, rows: rowTexts, structural, matches, uid };
}
