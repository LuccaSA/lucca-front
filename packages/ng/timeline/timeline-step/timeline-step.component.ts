import { ChangeDetectionStrategy, Component, input, ViewEncapsulation } from '@angular/core';
import { luBooleanAttribute, PortalContent } from '@lucca-front/ng/core';
import { TimelineStepState } from '../timeline-step.type';

@Component({
	selector: 'lu-timeline-step',
	templateUrl: './timeline-step.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'timeline2-step',
	},
})
export class TimelineStepComponent {
	/**
	 * Changes the text displayed by the step.
	 */
	readonly label = input.required<PortalContent>();

	/**
	 * Marks the current step as late (warning) or failed (critical).
	 */
	readonly state = input<TimelineStepState | null>(null);

	/**
	 * Adds an explanatory text to the step, below its detail.
	 */
	readonly description = input<PortalContent | null>(null);

	/**
	 * Name of the person in charge of the step.
	 */
	readonly assignee = input<string | null>(null);

	/**
	 * Marks the step as carried out by the system, in place of an assignee.
	 */
	readonly automatic = input(false, { transform: luBooleanAttribute });

	/**
	 * Date of the step, formatted according to the locale.
	 */
	readonly date = input<Date | null>(null);
}
