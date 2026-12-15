import { afterRenderEffect, Directive, ElementRef, HostAttributeToken, inject, isDevMode } from '@angular/core';
import { LU_DATA_TABLE_INSTANCE } from './data-table.token';

/**
 * The native `<table>` of a `lu-data-table-wrapper`, written by the consumer so that any native or ARIA attribute,
 * as well as `<caption>`, works as on a plain table. Its options are set on the parent `lu-data-table-wrapper`.
 */
@Directive({
	selector: 'table[luDataTable]',
	host: {
		'[class]': 'dataTable.classMods()',
		'[attr.role]': 'dataTable.empty() ? "presentation" : role',
	},
})
export class DataTableDirective {
	protected readonly dataTable = inject(LU_DATA_TABLE_INSTANCE);
	readonly elementRef = inject<ElementRef<HTMLTableElement>>(ElementRef);
	/** Role written by the consumer, given back once the table is no longer empty. */
	protected readonly role = inject(new HostAttributeToken('role'), { optional: true });

	constructor() {
		afterRenderEffect(() => {
			const table = this.elementRef.nativeElement;
			if (isDevMode() && this.dataTable.empty() && (table.hasAttribute('aria-label') || table.hasAttribute('aria-labelledby'))) {
				console.warn('[lu-data-table-wrapper] An empty table with aria-label or aria-labelledby stays exposed: browsers ignore its role="presentation". Remove its name while the table is empty.');
			}
		});
	}
}
