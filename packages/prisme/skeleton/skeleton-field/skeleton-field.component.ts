import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { luBooleanAttribute, luNumberAttribute, ɵinjectSkeletonWidthRandomKey } from '@lucca/prisme/core';

@Component({
	selector: 'lu-skeleton-field,pr-skeleton-field',
	templateUrl: './skeleton-field.component.html',
	styleUrl: './skeleton-field.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.--components-skeleton-text-widthRandomKey]': 'skeletonWidthRandomKey',
	},
})
export class SkeletonFieldComponent {
	// Freezes the skeleton widths when the app provides LU_RANDOM
	protected readonly skeletonWidthRandomKey = ɵinjectSkeletonWidthRandomKey();

	/**
	 * Applies dark color for skeleton
	 */
	readonly dark = input(false, { transform: luBooleanAttribute });

	/**
	 * Hide the field label skeleton
	 */
	readonly hiddenLabel = input(false, { transform: luBooleanAttribute });

	/**
	 * Changes the size of the skeleton field
	 */
	readonly size = input<'XS' | 'S' | 'M'>();

	/**
	 * Defines the number of row
	 */
	readonly rows = input(1, { transform: luNumberAttribute });

	readonly lines = computed(() => Array.from({ length: this.rows() }));
}
