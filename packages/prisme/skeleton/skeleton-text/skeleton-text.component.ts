import { ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute, luNumberAttribute, ɵinjectRandomPercent } from '@lucca/prisme/core';
import { SkeletonTextAlign, SkeletonTextStyle, SkeletonTextWidth } from './skeleton-text.type';

@Component({
	selector: 'lu-skeleton-text,pr-skeleton-text',
	templateUrl: './skeleton-text.component.html',
	styleUrl: './skeleton-text.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'skeleton skeletonText is-loading',
		'[class.mod-dark]': 'dark()',
		inert: '',
	},
})
export class SkeletonTextComponent {
	/**
	 * Defines the number of lines
	 */
	readonly lines = input(1, { transform: luNumberAttribute });

	/**
	 * Applies the typography of a body size or a heading to the skeleton lines
	 */
	readonly textStyle = input<SkeletonTextStyle>('bodyM');

	/**
	 * Applies a width to every line: any CSS length (e.g. 50%), or 'random' for a random width between 33% and 66%. When not set, a single line takes the full width, and several lines look like a paragraph: random widths, the last one shorter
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

	readonly #getRandomPercent = ɵinjectRandomPercent(98, 100);

	readonly widths = computed(() => {
		const count = this.lines();
		const width = this.width();
		return Array.from({ length: count }, (_, index) => {
			if (width === 'random') {
				return this.#getRandomPercent(33, 66);
			}
			if (width) {
				return width;
			}
			// A single line keeps the CSS default (100%), like .skeleton-item in HTML
			if (count === 1) {
				return null;
			}
			return index === count - 1 ? this.#getRandomPercent(33, 66) : this.#getRandomPercent();
		});
	});

	readonly textClass = computed(() => (this.textStyle() === 'bodyM' ? null : `pr-u-${this.textStyle()}`));
}
