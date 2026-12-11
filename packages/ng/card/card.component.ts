import { CdkDrag } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, inject, input, ViewEncapsulation } from '@angular/core';
import { LuccaIcon } from '@lucca-front/icons';
import { BubbleIconComponent } from '@lucca-front/ng/bubble-icon';
import { luNumberAttribute } from '@lucca-front/ng/core';
import { ReorderHandleComponent } from '@lucca-front/ng/reorder';
import { CardHeadingLevel, CardSize } from './card.type';
import { CardWrapperComponent } from './wrapper/card-wrapper.component';

/**
 * Several cards must be grouped in a `lu-card-wrapper`, which carries the list semantics.
 * A card that carries `cdkDrag` displays a `lu-reorder-handle`: in a `luReorder` list, it can also be moved without dragging.
 * Optional content must be wrapped in an `@if` (`@if (description) { {{ description }} }`): an empty interpolation still counts as content and keeps the space below the title.
 */
@Component({
	selector: 'lu-card',
	templateUrl: './card.component.html',
	styleUrl: './card.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	imports: [BubbleIconComponent, ReorderHandleComponent],
	host: {
		class: 'card2',
		'[class.mod-S]': 'sizeValue() === "S"',
		'[attr.role]': 'wrapperRef ? "listitem" : null',
	},
})
export class CardComponent {
	protected readonly wrapperRef = inject(CardWrapperComponent, { optional: true });

	/**
	 * Only the `cdkDrag` of the card itself: a card nested in a draggable item has no handle
	 */
	readonly #drag = inject(CdkDrag, { optional: true, self: true });

	protected readonly draggable = !!this.#drag;

	/**
	 * Heading level of the card title
	 */
	readonly headingLevel = input(3, { transform: luNumberAttribute<CardHeadingLevel> });

	/**
	 * Size of the card
	 */
	readonly size = input<CardSize | null>(null);

	/**
	 * Decorative icon displayed in a bubble before the title.
	 * Project an element with the `cardHeaderStartSlot` attribute to display custom content instead: the illustration is only centered on the title and content with the bubble.
	 */
	readonly bubbleIcon = input<LuccaIcon>();

	protected readonly headingLevelValue = computed(() => this.wrapperRef?.headingLevel() ?? this.headingLevel());

	protected readonly sizeValue = computed(() => this.wrapperRef?.size() ?? this.size());

	protected readonly handleSize = computed(() => (this.sizeValue() === 'S' ? 'XS' : 'S'));

	constructor() {
		// The drag preview stays in the wrapper list, to keep the layout the wrapper gives to its cards (grid). `cdkDragPreviewContainer` still overrides it
		if (this.#drag && !this.#drag.previewContainer) {
			this.#drag.previewContainer = 'parent';
		}
	}
}
