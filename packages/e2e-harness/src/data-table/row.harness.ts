import type { Locator } from '@playwright/test';
import { LuHarness } from '../core/harness.js';
import { dataHeaders, dataValues, type LuDataTableColumn, type LuDataTableSnapshot, resolveColumn, snapshotRows, toRecord } from './columns.js';
import { SELECTION_CELL_SELECTOR, setSelected } from './selection.js';

/**
 * One row of a data table, in its body or its foot. Obtained from `LuDataTableHarness.row()`,
 * `findRow()`, `rows()` or `footRow()`, never built by hand.
 *
 * Its cells are read as text, keyed by the header of their column. Anything else a row holds — a
 * field, an action button, a select — is reached through `locator`, the row itself, handed as a
 * scope to that component's own harness:
 *
 * ```ts
 * const row = await table.findRow('Lucca Paris');
 * const owner = LuSimpleSelectHarness.byLabel(row.locator, 'Owner');
 * await row.locator.getByRole('button', { name: 'Edit' }).click();
 * ```
 */
export class LuDataTableRowHarness extends LuHarness {
	constructor(host: Locator) {
		super(host);
	}

	/**
	 * The text of each of the row's data cells, aligned with the table's `columnHeaders()`: the drag
	 * and selection cells are left out. A cell is read as the user sees it, whitespace collapsed.
	 *
	 * A cell holding a field reads as the field's label, not its value: drive the field with its own
	 * harness, scoped to `locator`.
	 */
	async values(): Promise<string[]> {
		const snapshot = await this.#snapshot();
		return dataValues(snapshot.rows[0] ?? [], snapshot.structural);
	}

	/**
	 * The row as `{ [columnHeader]: cellText }`. Throws when two column headers have the same text:
	 * read such a row with `values()`, or one cell by its column index.
	 */
	async read(): Promise<Record<string, string>> {
		const snapshot = await this.#snapshot();
		return toRecord(dataHeaders(snapshot), dataValues(snapshot.rows[0] ?? [], snapshot.structural));
	}

	/**
	 * The text of one cell. The column is given by its whole header text, a `RegExp`, or its
	 * zero-based index among `columnHeaders()`. Throws when the column matches no header, or several.
	 *
	 * In a table without a head row, a column can only be given by its index among the row's data
	 * cells.
	 */
	async cell(column: LuDataTableColumn): Promise<string> {
		const snapshot = await this.#snapshot();
		const headers = dataHeaders(snapshot);
		const values = dataValues(snapshot.rows[0] ?? [], snapshot.structural);
		const index = resolveColumn(headers, column, snapshot.head.length > 0 ? headers.length : values.length);
		const value = values[index];
		if (value === undefined) {
			throw new Error(`This row has no cell in column ${index}: a cell spanning several columns shifts the ones after it.`);
		}
		return value;
	}

	/**
	 * Whether the row offers a selection checkbox, which needs the table `selectable` and the row a
	 * `selectedLabel`.
	 */
	async isSelectable(): Promise<boolean> {
		await this.host.waitFor({ state: 'attached' });
		return (await this.#checkbox().count()) > 0;
	}

	/** Whether the row's selection checkbox is checked; `false` for a row that cannot be selected. */
	async isSelected(): Promise<boolean> {
		return (await this.isSelectable()) && this.#checkbox().isChecked();
	}

	/** Whether the row's selection checkbox refuses interaction, which the row's `disabled` input does. */
	async isSelectionDisabled(): Promise<boolean> {
		return (await this.isSelectable()) && this.#checkbox().isDisabled();
	}

	/**
	 * Checks the row's selection checkbox, doing nothing when it already is. Throws when the row
	 * cannot be selected, or its selection is disabled, rather than waiting on a click that does
	 * nothing.
	 */
	async select(): Promise<void> {
		await this.host.waitFor({ state: 'attached' });
		await setSelected(this.#checkbox(), true, 'This row');
	}

	/** Unchecks the row's selection checkbox, with the same contract as `select()`. */
	async deselect(): Promise<void> {
		await this.host.waitFor({ state: 'attached' });
		await setSelected(this.#checkbox(), false, 'This row');
	}

	/**
	 * The row and the head row of its table, read in one go. Waits for the row, and fails on a
	 * locator that matches several rows — a `findRow` whose text more than one row holds.
	 */
	#snapshot(): Promise<LuDataTableSnapshot> {
		return this.host.evaluate(snapshotRows);
	}

	#checkbox(): Locator {
		return this.host.locator(SELECTION_CELL_SELECTOR).getByRole('checkbox');
	}
}
