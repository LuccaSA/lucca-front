import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute, luNumberAttribute, ɵinjectSkeletonWidthRandomKey } from '@lucca/prisme/core';
import { SkeletonTextAlign, SkeletonTextStyle, SkeletonTextWidth } from './skeleton-text.type';

@Component({
	selector: 'lu-skeleton-text,pr-skeleton-text',
	templateUrl: './skeleton-text.component.html',
	styleUrl: './skeleton-text.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'skeleton is-loading',
		'[class.mod-dark]': 'dark()',
		inert: '',
		'[style.--components-skeleton-text-widthRandomKey]': 'skeletonWidthRandomKey',
	},
})
export class SkeletonTextComponent {
	// Freezes the skeleton widths when the app provides LU_RANDOM
	protected readonly skeletonWidthRandomKey = ɵinjectSkeletonWidthRandomKey();

	/**
	 * Defines the number of lines
	 */
	readonly lines = input(1, { transform: luNumberAttribute });

	/**
	 * Applies the typography of a body size or a heading to the skeleton lines
	 */
	readonly textStyle = input<SkeletonTextStyle>('bodyM');

	/**
	 * Applies a width to every line: any CSS length (e.g. 50%), or 'random' for a random width between 33% and 66%. When not set, a single line has a random width, and several lines look like a paragraph: the last one shorter
	 */
	readonly width = input<SkeletonTextWidth>();

	/**
	 * Horizontally aligns the lines
	 */
	readonly align = input<SkeletonTextAlign>('start');

	/**
	 * Applies dark color for skeleton
	 */
	readonly dark = input(false, { transform: luBooleanAttribute });

	readonly items = computed(() => {
		const count = this.lines();
		const width = this.width();
		const fixedWidth = width && width !== 'random' ? width : null;
		// Without a width, several lines look like a paragraph: nearly full lines, the last one keeps the default random width
		return Array.from({ length: count }, (_, index) => ({ width: fixedWidth, paragraphLine: !width && index < count - 1 }));
	});

	readonly textClass = computed(() => (this.textStyle() === 'bodyM' ? null : `pr-u-${this.textStyle()}`));
}
