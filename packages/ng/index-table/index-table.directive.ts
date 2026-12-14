import { Directive, ElementRef, inject } from '@angular/core';
import { LU_INDEX_TABLE_INSTANCE } from './index-table.token';

/**
 * The native `<table>` of a `lu-index-table-wrapper`, written by the consumer so that any native or ARIA attribute,
 * as well as `<caption>`, works as on a plain table. Its options are set on the parent `lu-index-table-wrapper`.
 */
@Directive({
	selector: 'table[luIndexTable]',
	host: {
		'[class]': 'indexTable.classMods()',
		'[attr.role]': 'indexTable.empty() ? "presentation" : null',
	},
})
export class IndexTableDirective {
	protected readonly indexTable = inject(LU_INDEX_TABLE_INSTANCE);
	readonly elementRef = inject<ElementRef<HTMLTableElement>>(ElementRef);
}
