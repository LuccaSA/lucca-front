import { afterNextRender, ChangeDetectionStrategy, Component, computed, contentChild, contentChildren, ElementRef, forwardRef, input, isDevMode, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute, ResponsiveConfig } from '@lucca-front/ng/core';

import { IndexTableHeadComponent } from './index-table-head/index-table-head.component';
import { IndexTableRowComponent } from './index-table-row/index-table-row.component';
import { IndexTableDirective } from './index-table.directive';
import { LU_INDEX_TABLE_INSTANCE } from './index-table.token';

@Component({
	selector: 'lu-index-table-wrapper',
	standalone: true,
	templateUrl: './index-table-wrapper.component.html',
	styleUrl: './index-table-wrapper.component.scss',
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'indexTableWrapper',
	},
	providers: [
		{
			provide: LU_INDEX_TABLE_INSTANCE,
			useExisting: forwardRef(() => IndexTableWrapperComponent),
		},
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IndexTableWrapperComponent {
	protected readonly table = contentChild(IndexTableDirective);
	readonly tableRef = computed<ElementRef<Element> | undefined>(() => this.table()?.elementRef);

	/** Makes the rows selectable with checkboxes. */
	readonly selectable = input(false, { transform: luBooleanAttribute });
	/** Gives the columns a fixed width. */
	readonly layoutFixed = input(false, { transform: luBooleanAttribute });
	/** Marks the table as empty: it gets `role="presentation"` and its header becomes `inert`. The empty state goes in a row of the body. Remove the `aria-label` / `aria-labelledby` of the table while it is empty: browsers ignore `role="presentation"` on a named table. */
	readonly empty = input(false, { transform: luBooleanAttribute });

	/** Applies modifiers depending on the screen size, e.g. `{ layoutFixedAtMediaMinS: true }`. */
	readonly responsive = input<ResponsiveConfig<'layoutFixed', true>>({});

	readonly rows = contentChildren(IndexTableRowComponent, { descendants: true });
	readonly header = contentChild(IndexTableHeadComponent, { descendants: true });

	readonly cols = computed(() => this.header()?.cols());

	readonly classMods = computed(() => {
		return {
			indexTable: true,
			['mod-selectable']: this.selectable(),
			['mod-layoutFixed']: this.layoutFixed(),
			...Object.entries(this.responsive()).reduce((acc, [key, value]) => {
				return {
					...acc,
					[`mod-${key}`]: value,
				};
			}, {}),
		};
	});

	constructor() {
		afterNextRender(() => {
			if (isDevMode() && !this.table()) {
				console.warn('[lu-index-table-wrapper] No <table luIndexTable> found: write the table yourself inside lu-index-table-wrapper (`ng update @lucca-front/ng` migrates the former markup).');
			}
		});
	}
}
