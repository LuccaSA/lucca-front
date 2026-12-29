import { formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, LOCALE_ID, TemplateRef, viewChild, ViewEncapsulation } from '@angular/core';
import { IntlParamsPipe, luBooleanAttribute, PortalContent, PortalDirective } from '@lucca-front/ng/core';
import { TimelineStepState } from '../timeline-step.type';
import { LuTimelineLabel } from '../timeline.translate';

@Component({
	selector: 'lu-timeline-step',
	templateUrl: './timeline-step.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [PortalDirective, IntlParamsPipe],
})
export class TimelineStepComponent {
	readonly #locale = inject(LOCALE_ID);

	/**
	 * @internal Content of the step, rendered by the parent timeline in its own list item.
	 */
	readonly content = viewChild.required<TemplateRef<unknown>>('content');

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

	protected readonly todoKey = computed<keyof LuTimelineLabel | null>(() => {
		if (this.automatic()) {
			return 'automatic';
		}
		if (this.assignee()) {
			return this.date() ? 'todoAssigneeAndDate' : 'todoAssignee';
		}
		return this.date() ? 'todoDate' : null;
	});

	protected readonly detailParams = computed(() => {
		const date = this.date();
		return {
			assignee: this.assignee() ?? '',
			date: date ? formatDate(date, 'shortDate', this.#locale) : '',
		};
	});
}
