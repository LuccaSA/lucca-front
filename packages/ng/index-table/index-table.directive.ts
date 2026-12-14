import { afterRenderEffect, Directive, ElementRef, HostAttributeToken, inject, isDevMode } from '@angular/core';
import { LU_INDEX_TABLE_INSTANCE } from './index-table.token';

/**
 * The native `<table>` of a `lu-index-table-wrapper`, written by the consumer so that any native or ARIA attribute,
 * as well as `<caption>`, works as on a plain table. Its options are set on the parent `lu-index-table-wrapper`.
 */
@Directive({
	selector: 'table[luIndexTable]',
	host: {
		'[class]': 'indexTable.classMods()',
		'[attr.role]': 'indexTable.empty() ? "presentation" : role',
	},
})
export class IndexTableDirective {
	protected readonly indexTable = inject(LU_INDEX_TABLE_INSTANCE);
	readonly elementRef = inject<ElementRef<HTMLTableElement>>(ElementRef);
	/** Role written by the consumer, given back once the table is no longer empty. */
	protected readonly role = inject(new HostAttributeToken('role'), { optional: true });

	constructor() {
		afterRenderEffect(() => {
			const table = this.elementRef.nativeElement;
			if (isDevMode() && this.indexTable.empty() && (table.hasAttribute('aria-label') || table.hasAttribute('aria-labelledby'))) {
				console.warn('[lu-index-table-wrapper] An empty table with aria-label or aria-labelledby stays exposed: browsers ignore its role="presentation". Remove its name while the table is empty.');
			}
		});
	}
}
