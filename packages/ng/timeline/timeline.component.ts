import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute, luNumberAttribute } from '@lucca-front/ng/core';

@Component({
	selector: 'lu-timeline',
	templateUrl: './timeline.component.html',
	styleUrl: './timeline.component.scss',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'timeline2',
	},
})
export class TimelineComponent {
	/**
	 * Displays the timeline horizontally: steps shrink to their dots and only the current step is detailed.
	 */
	readonly horizontal = input(false, { transform: luBooleanAttribute });

	/**
	 * Position of the current step, starting at 1. Steps before it are past, steps after it are to come.
	 */
	readonly current = input(1, { transform: luNumberAttribute });

	/**
	 * Lets the past steps fold behind a toggle. The first step and the current step always stay visible.
	 */
	readonly collapsable = input(false, { transform: luBooleanAttribute });
}
