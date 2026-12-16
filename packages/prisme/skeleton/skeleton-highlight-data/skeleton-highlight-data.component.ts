import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { luBooleanAttribute, ɵinjectSkeletonWidthRandomKey } from '@lucca/prisme/core';

@Component({
	selector: 'lu-skeleton-highlight-data',
	templateUrl: './skeleton-highlight-data.component.html',
	styleUrl: './skeleton-highlight-data.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.--components-skeleton-text-widthRandomKey]': 'skeletonWidthRandomKey',
	},
})
export class SkeletonHighlightDataComponent {
	// Freezes the skeleton widths when the app provides LU_RANDOM
	protected readonly skeletonWidthRandomKey = ɵinjectSkeletonWidthRandomKey();

	/**
	 * Applies dark color for skeleton
	 */
	readonly dark = input(false, { transform: luBooleanAttribute });
}
