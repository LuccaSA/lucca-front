import { ConnectionPositionPair } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, LOCALE_ID, TemplateRef, viewChild, ViewEncapsulation } from '@angular/core';
import { IntlParamsPipe, luBooleanAttribute, PortalContent, PortalDirective } from '@lucca-front/ng/core';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { StatusBadgeComponent } from '@lucca-front/ng/status-badge';
import { TimelineStepProgress, TimelineStepState } from '../timeline-step.type';
import { LuTimelineLabel } from '../timeline.translate';

// Bottom of the step dot from the top of the step: its offset (2px) and its size (20px), as in the timeline2 styles
const DOT_BLOCK_END = 22;
// Gap between the step dot and the popover
const POPOVER_GAP = 4;

@Component({
	selector: 'lu-timeline-step',
	templateUrl: './timeline-step.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [PortalDirective, IntlParamsPipe, NgTemplateOutlet, PopoverDirective, StatusBadgeComponent],
})
export class TimelineStepComponent {
	// Short date of the locale, with the year in full, as in the date pickers (date2)
	readonly #dateFormat = new Intl.DateTimeFormat(inject(LOCALE_ID));

	// The popover opens below the step dot, aligned with its start, or above the step when there is no room below
	protected readonly popoverPositions = [
		new ConnectionPositionPair({ originX: 'start', originY: 'top' }, { overlayX: 'start', overlayY: 'top' }, 0, DOT_BLOCK_END + POPOVER_GAP),
		new ConnectionPositionPair({ originX: 'start', originY: 'top' }, { overlayX: 'start', overlayY: 'bottom' }, 0, -POPOVER_GAP),
	];

	/**
	 * @internal Content of the step, rendered by the parent timeline in its own list item.
	 */
	readonly content = viewChild.required<TemplateRef<unknown>>('content');

	/**
	 * Changes the text displayed by the step.
	 */
	readonly label = input.required<PortalContent>();

	/**
	 * Marks the current step as late (warning) or failed (critical). Ignored on the other steps.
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

	// The critical state uses the error palette, as Palette has no critical value
	protected readonly statePalette = { warning: 'warning', critical: 'error' } as const;

	protected detailKey(progress: TimelineStepProgress): keyof LuTimelineLabel | null {
		// A failed step shows the date of the failure in place of its detail
		if (progress === 'current' && this.state() === 'critical' && this.date()) {
			return 'criticalDate';
		}
		const tense = progress === 'past' ? 'done' : 'todo';
		// "Automatic step" replaces the assignee, not the date
		if (this.automatic()) {
			if (!this.date()) {
				return 'automatic';
			}
			return tense === 'done' ? 'automaticDoneDate' : 'automaticTodoDate';
		}
		if (this.assignee()) {
			return this.date() ? `${tense}AssigneeAndDate` : `${tense}Assignee`;
		}
		return this.date() ? `${tense}Date` : null;
	}

	protected readonly detailParams = computed(() => {
		const date = this.date();
		return {
			assignee: this.assignee() ?? '',
			date: date ? this.#dateFormat.format(date) : '',
		};
	});
}
