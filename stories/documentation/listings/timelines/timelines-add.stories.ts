import { Meta, StoryObj } from '@storybook/angular-vite';

interface TimelinesAddStepStory {}

export default {
	title: 'Documentation/Listings/Timelines/Add Step',
	parameters: {
		docs: {
			description: {
				component: '⚠️ Déprécié : remplacer par le composant Timeline (`lu-timeline`).',
			},
		},
	},
	argTypes: {},
} as Meta;

function getTemplate(args: TimelinesAddStepStory): string {
	return `
	<ol class="timeline mod-number mod-addStep">
		<li class="timeline-step">
			<div class="timeline-step-title">
				First step
			</div>
		</li>
		<li class="timeline-step">
			<div class="timeline-step-title">
				Second step
			</div>
		</li>
		<li class="timeline-step" aria-current="step">
			<div class="timeline-step-title">
				Current step
			</div>
		</li>
		<li class="timeline-step">
			<div class="timeline-step-title">
				<button type="button" class="button palette-neutral mod-S pr-u-positionStatic">
					<span class="timeline-step-title-icon" aria-hidden="true"></span>
					Add step
				</button>
			</div>
		</li>
	</ol>
	`;
}

const Template = (args: TimelinesAddStepStory) => ({
	props: args,
	template: getTemplate(args),
});

export const AddStep: StoryObj<TimelinesAddStepStory> = {
	args: {},
	render: Template,
};
