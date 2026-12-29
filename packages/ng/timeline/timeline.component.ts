import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, contentChildren, input, ViewEncapsulation } from '@angular/core';
import { intlInputOptions, luBooleanAttribute, luNumberAttribute, PortalDirective } from '@lucca-front/ng/core';
import { TimelineStepProgress } from './timeline-step.type';
import { TimelineStepComponent } from './timeline-step/timeline-step.component';
import { LU_TIMELINE_TRANSLATIONS } from './timeline.translate';

@Component({
	selector: 'lu-timeline',
	templateUrl: './timeline.component.html',
	styleUrl: './timeline.component.scss',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [NgTemplateOutlet, PortalDirective],
	host: {
		class: 'timeline2',
		'[class.mod-horizontal]': 'horizontal()',
	},
})
export class TimelineComponent {
	protected readonly steps = contentChildren(TimelineStepComponent);

	readonly intl = input(...intlInputOptions(LU_TIMELINE_TRANSLATIONS));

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

	// In horizontal, the current step is detailed next to the dots, out of the list
	protected readonly currentStep = computed(() => this.steps()[this.current() - 1] ?? null);

	protected progressOf(index: number): TimelineStepProgress {
		const position = index + 1;
		const current = this.current();
		return position < current ? 'past' : position === current ? 'current' : 'future';
	}
}
