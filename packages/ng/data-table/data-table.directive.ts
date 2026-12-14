import { Directive, ElementRef, inject } from '@angular/core';
import { LU_DATA_TABLE_INSTANCE } from './data-table.token';

/**
 * The native `<table>` of a `lu-data-table-wrapper`, written by the consumer so that any native or ARIA attribute,
 * as well as `<caption>`, works as on a plain table. Its options are set on the parent `lu-data-table-wrapper`.
 */
@Directive({
	selector: 'table[luDataTable]',
	host: {
		'[class]': 'dataTable.classMods()',
		'[attr.role]': 'dataTable.empty() ? "presentation" : null',
	},
})
export class DataTableDirective {
	protected readonly dataTable = inject(LU_DATA_TABLE_INSTANCE);
	readonly elementRef = inject<ElementRef<HTMLTableElement>>(ElementRef);
}
