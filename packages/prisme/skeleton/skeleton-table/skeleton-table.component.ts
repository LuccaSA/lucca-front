import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { luBooleanAttribute, luNumberAttribute, ɵinjectSkeletonWidthRandomKey } from '@lucca/prisme/core';
import { SkeletonColsAlign } from '../skeleton.type';

export type ColAlignTable = 'start' | 'center' | 'end';

@Component({
	selector: 'lu-skeleton-table,pr-skeleton-table',
	templateUrl: './skeleton-table.component.html',
	styleUrl: './skeleton-table.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [NgTemplateOutlet],
	host: {
		'[style.--components-skeleton-text-widthRandomKey]': 'skeletonWidthRandomKey',
	},
})
export class SkeletonTableComponent {
	// Freezes the skeleton widths when the app provides LU_RANDOM
	protected readonly skeletonWidthRandomKey = ɵinjectSkeletonWidthRandomKey();

	/**
	 * Skeleton only show in table body
	 */
	readonly tableBodyOnly = input(false, { transform: luBooleanAttribute });

	/**
	 * Defines the number of cols (5 by default)
	 */
	readonly cols = input(5, { transform: luNumberAttribute });

	/**
	 * Defines the horizontal alignment of the cells content
	 */
	readonly colsAlign = input<Record<number, SkeletonColsAlign>>({});

	/**
	 * Defines the number of row (8 by default)
	 */
	readonly rows = input(8, { transform: luNumberAttribute });

	readonly colsNumber = computed<number[]>(() => Array.from({ length: this.cols() }, (_, index) => index + 1));
	readonly rowsNumber = computed<unknown[]>(() => new Array(this.rows()));
}
