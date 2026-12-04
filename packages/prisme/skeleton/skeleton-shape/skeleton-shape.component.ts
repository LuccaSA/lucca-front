import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute } from '@lucca/prisme/core';
import { SkeletonShape, SkeletonShapeSize } from './skeleton-shape.type';

@Component({
	selector: 'lu-skeleton-shape,pr-skeleton-shape',
	templateUrl: './skeleton-shape.component.html',
	styleUrl: './skeleton-shape.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'skeleton is-loading',
		'[class.mod-dark]': 'dark()',
		inert: '',
	},
})
export class SkeletonShapeComponent {
	/**
	 * Changes the shape of the skeleton
	 */
	readonly shape = input<SkeletonShape>('square');

	/**
	 * Changes the size of the skeleton shape
	 */
	readonly size = input<SkeletonShapeSize>('M');

	/**
	 * Applies dark color for skeleton
	 */
	readonly dark = input(false, { transform: luBooleanAttribute });

	readonly sizeClass = computed(() => (this.size() === 'M' ? null : `mod-${this.size()}`));
}
