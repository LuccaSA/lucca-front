import { afterRenderEffect, ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';
import { luBooleanAttribute, ResponsiveConfig } from '@lucca-front/ng/core';
import {
	IndexTableBodyComponent,
	IndexTableBodyGroupDirective,
	IndexTableComponent,
	IndexTableFootComponent,
	IndexTableHeadComponent,
	IndexTableRowCellComponent,
	IndexTableRowCellHeaderComponent,
	IndexTableRowComponent,
} from '@lucca-front/ng/index-table';
import { NodesDirective } from '../dialog';
import { PageAttributesDirective, PageTableElement, TableCell } from './page-table';

/**
 * `lu-index-table`, rendering the `<table>` the page writes in it, see `PageTableElement`.
 */
@Component({
	selector: 'lu-web-components-index-table',
	imports: [
		IndexTableBodyComponent,
		IndexTableBodyGroupDirective,
		IndexTableComponent,
		IndexTableFootComponent,
		IndexTableHeadComponent,
		IndexTableRowCellComponent,
		IndexTableRowCellHeaderComponent,
		IndexTableRowComponent,
		NodesDirective,
		PageAttributesDirective,
	],
	templateUrl: './index-table-element.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display: contents' },
})
export class IndexTableElementComponent extends PageTableElement {
	private readonly indexTable = viewChild(IndexTableComponent);

	/**
	 * Adds a checkbox at the start of each row with a `selected-label`, the header one checking them all
	 */
	readonly selectable = input(false, { transform: luBooleanAttribute });

	/**
	 * Gives the columns the widths of the header cells, `inline-size`
	 */
	readonly layoutFixed = input(false, { transform: luBooleanAttribute });

	/**
	 * Presents the table as empty: its header is inert
	 */
	readonly empty = input(false, { transform: luBooleanAttribute });

	/**
	 * Layout by breakpoint, `{ layoutFixedAtMediaMinS: true }`: a property only
	 */
	readonly responsive = input<ResponsiveConfig<'layoutFixed', true>>({});

	constructor() {
		super('indexTablePagination');
		afterRenderEffect(() => this.copyTableAttributes(this.indexTable()?.tableRef()?.nativeElement as HTMLElement | undefined));
	}

	/**
	 * `inline-size` of a header cell, in pixels
	 */
	protected inlineSize(cell: TableCell): number {
		return Number(cell.inlineSize ?? 0) || 0;
	}
}
