import { ChangeDetectionStrategy, Component, LOCALE_ID } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { TimelineComponent, TimelineStepComponent } from '@lucca-front/ng/timeline';
import { applicationConfig, Meta, StoryObj } from '@storybook/angular-vite';

@Component({
	selector: 'timeline-stories',
	templateUrl: './timeline.stories.html',
	imports: [TimelineComponent, TimelineStepComponent, ButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class TimelineStory {
	readonly d1 = new Date(2026, 2, 2);
	readonly d2 = new Date(2026, 2, 12);
	readonly d3 = new Date(2026, 2, 18);
}

export default {
	title: 'QA/Timeline',
	component: TimelineStory,
	decorators: [
		// Same locale as the texts of the HTML column
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		}),
	],
} as Meta;

const template = () => ({});

export const Basic: StoryObj<TimelineStory> = {
	args: {},
	render: template,
};
