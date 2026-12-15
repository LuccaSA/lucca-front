import { afterRenderEffect, ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';
import { luBooleanAttribute, luNumberAttribute, ResponsiveConfig } from '@lucca-front/ng/core';
import {
	DataTableBodyComponent,
	DataTableBodyGroupDirective,
	DataTableComponent,
	DataTableFootComponent,
	DataTableHeadComponent,
	DataTableRowCellComponent,
	DataTableRowCellHeaderComponent,
	DataTableRowComponent,
	DataTableVerticalAlign,
} from '@lucca-front/ng/data-table';
import { NodesDirective } from '../dialog';
import { PageAttributesDirective, PageTableElement } from './page-table';

/**
 * `lu-data-table`, rendering the `<table>` the page writes in it, see `PageTableElement`.
 */
@Component({
	selector: 'lu-web-components-data-table',
	imports: [
		DataTableBodyComponent,
		DataTableBodyGroupDirective,
		DataTableComponent,
		DataTableFootComponent,
		DataTableHeadComponent,
		DataTableRowCellComponent,
		DataTableRowCellHeaderComponent,
		DataTableRowComponent,
		NodesDirective,
		PageAttributesDirective,
	],
	templateUrl: './data-table-element.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
})
export class DataTableElementComponent extends PageTableElement {
	private readonly dataTable = viewChild(DataTableComponent);

	/**
	 * Adds a checkbox at the start of each row with a `selected-label`, the header one checking them all
	 */
	readonly selectable = input(false, { transform: luBooleanAttribute });

	/**
	 * Gives the columns the widths of the header cells, `fixed-width` or `inline-size`
	 */
	readonly layoutFixed = input(false, { transform: luBooleanAttribute });

	/**
	 * Adds borders between the cells
	 */
	readonly cellBorder = input(false, { transform: luBooleanAttribute });

	/**
	 * Removes the outer border, for a table nested in another component
	 */
	readonly nested = input(false, { transform: luBooleanAttribute });

	/**
	 * Lets the table overflow its container instead of scrolling
	 */
	readonly noOverflow = input(false, { transform: luBooleanAttribute });

	/**
	 * Presents the table as empty: its header is inert
	 */
	readonly empty = input(false, { transform: luBooleanAttribute });

	/**
	 * Vertical alignment of the cell contents
	 */
	readonly verticalAlign = input<DataTableVerticalAlign | null>(null);

	/**
	 * Number of columns stuck at the start while scrolling horizontally
	 */
	readonly stickyColsStart = input(0, { transform: luNumberAttribute });

	/**
	 * Number of columns stuck at the end while scrolling horizontally
	 */
	readonly stickyColsEnd = input(0, { transform: luNumberAttribute });

	/**
	 * Layout by breakpoint, `{ layoutFixedAtMediaMinS: true }`: a property only
	 */
	readonly responsive = input<ResponsiveConfig<'layoutFixed', true>>({});

	constructor() {
		super('dataTablePagination');
		afterRenderEffect(() => this.copyTableAttributes(this.dataTable()?.tableRef()?.nativeElement as HTMLElement | undefined));
	}
}
