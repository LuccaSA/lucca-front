import { Meta, StoryObj } from '@storybook/angular-vite';

interface TimelinesBasicStory {
	number: boolean;
	size: string;
}

export default {
	title: 'Documentation/Listings/Timelines/Basic',
	parameters: {
		docs: {
			description: {
				component: '⚠️ Déprécié : remplacer par le composant Timeline (`lu-timeline`).',
			},
		},
	},
	argTypes: {
		number: {
			control: {
				type: 'boolean',
			},
			description: 'Présente la liste sous une forme ordonnée (avec un numéro associé à chaque élément).',
		},
		size: {
			options: ['', 'mod-S', 'mod-L'],
			control: {
				type: 'radio',
			},
			description: 'Modifie la taille du composant.',
		},
	},
} as Meta;

function getTemplate(args: TimelinesBasicStory): string {
	const classes = [args.size].filter(Boolean).join(' ');
	const number = args.number ? `mod-number` : '';
	return `
	<ol class="timeline ${classes} ${number}">
		<li class="timeline-step">
			<span class="timeline-step-title">
				<a href="#" class="timeline-step-title-action">Previous step</a>
			</span>
		</li>
		<li class="timeline-step" aria-current="step">
			<span class="timeline-step-title">
				Current step
			</span>
		</li>
		<li class="timeline-step">
			<span class="timeline-step-title">
				Next step
			</span>
		</li>
		<li class="timeline-step">
			<span class="timeline-step-title">
				Final step
			</span>
		</li>
	</ol>
	`;
}

const Template = (args: TimelinesBasicStory) => ({
	props: args,
	template: getTemplate(args),
});

export const Basic: StoryObj<TimelinesBasicStory> = {
	args: { number: false, size: '' },
	render: Template,
};
