import { Meta, StoryObj } from '@storybook/angular-vite';

interface TimelinesProgressStory {
	progress: number;
}

export default {
	title: 'Documentation/Listings/Timelines/Progress',
	parameters: {
		docs: {
			description: {
				component: '⚠️ Déprécié : remplacer par le composant Timeline (`lu-timeline`).',
			},
		},
	},
	argTypes: {
		progress: {
			control: {
				type: 'range',
				min: 0,
				max: 100,
				step: 1,
			},
			description: 'Progression en pourcentage entre deux étapes.',
		},
	},
} as Meta;

function getTemplate(args: TimelinesProgressStory): string {
	return `
	<ol class="timeline mod-progress">
		<li class="timeline-step">
			<div class="timeline-step-title">
				First step
			</div>
		</li>
		<li class="timeline-step" aria-current="step" [attr.style]="'--progress:' + progress + '%'">
			<div class="timeline-step-title">
				Current step
			</div>
		</li>
		<li class="timeline-step">
			<div class="timeline-step-title">
				Next step
			</div>
		</li>
	</ol>
	`;
}

const Template = (args: TimelinesProgressStory) => ({
	props: args,
	template: getTemplate(args),
});

export const Progress: StoryObj<TimelinesProgressStory> = {
	args: { progress: 50 },
	render: Template,
};
