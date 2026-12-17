import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { luNumberAttribute, ɵinjectSkeletonWidthRandomKey } from '@lucca/prisme/core';

@Component({
	selector: 'lu-skeleton-card',
	templateUrl: './skeleton-card.component.html',
	styleUrl: './skeleton-card.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.--components-skeleton-text-widthRandomKey]': 'skeletonWidthRandomKey',
	},
})
export class SkeletonCardComponent {
	// Freezes the skeleton widths when the app provides LU_RANDOM
	protected readonly skeletonWidthRandomKey = ɵinjectSkeletonWidthRandomKey();

	/**
	 * Defines the number of description lines in card
	 */
	readonly descriptionLines = input(1, { transform: luNumberAttribute });

	readonly lines = computed(() => Array.from({ length: this.descriptionLines() }));
}
