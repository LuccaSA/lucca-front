import { ButtonComponent } from '@lucca-front/ng/button';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

interface AnimationBasicStory {
	animation: string;
}

export default {
	title: 'Documentation/Toolbox/Animations/CSS',
	argTypes: {
		animation: {
			options: [
				'',
				'FadeIn',
				'FadeOut',
				'ScaleIn',
				'ScaleOut',
				'ZoomIn',
				'ZoomOut',
				'ScaleInTop',
				'ScaleOutTop',
				'ScaleInRight',
				'ScaleOutRight',
				'ScaleInBottom',
				'ScaleOutBottom',
				'ScaleInLeft',
				'ScaleOutLeft',
				'SlideIn',
				'SlideInTop',
				'SlideOut',
				'SlideOutTop',
				'SlideInRight',
				'SlideOutRight',
				'SlideInBottom',
				'SlideOutBottom',
				'SlideInLeft',
				'SlideOutLeft',
				'Shake',
				'Pulse',
				'FadeOut',
				'SlideOut',
				'SlideOutTop',
				'SlideOutRight',
				'SlideOutBottom',
				'SlideOutLeft',
				'ScaleOut',
				'ScaleOutTop',
				'ScaleOutRight',
				'ScaleOutBottom',
				'ScaleOutLeft',
			],
			control: {
				type: 'select',
			},
		},
	},
} as Meta;

function getTemplate(args: AnimationBasicStory): string {
	const animation = args.animation ? ` pr-u-animated${args.animation}` : ``;
	return `
	<div class="demo${animation}"></div>
	`;
}

const Template = (args: AnimationBasicStory) => ({
	props: args,
	template: getTemplate(args),
	styles: [
		`
		.demo {
			inline-size: 5rem;
			block-size: 5rem;
			background-color: var(--palettes-neutral-500);
			border-radius: var(--pr-t-border-radius-structure);
		}

	`,
	],
});

export const Basic: StoryObj<AnimationBasicStory> = {
	render: Template,
};

interface AnimationEnterLeaveStory {
	enter: string;
	leave: string;
}

const enterAnimations = ['FadeIn', 'ZoomIn', 'ScaleInTop', 'ScaleInRight', 'ScaleInBottom', 'ScaleInLeft', 'SlideInTop', 'SlideInRight', 'SlideInBottom', 'SlideInLeft'];
const leaveAnimations = ['FadeOut', 'ZoomOut', 'ScaleOutTop', 'ScaleOutRight', 'ScaleOutBottom', 'ScaleOutLeft', 'SlideOutTop', 'SlideOutRight', 'SlideOutBottom', 'SlideOutLeft'];

export const EnterLeave: StoryObj<AnimationEnterLeaveStory & { visible: boolean }> = {
	name: 'Enter / leave',
	decorators: [moduleMetadata({ imports: [ButtonComponent] })],
	argTypes: {
		animation: { table: { disable: true } },
		enter: {
			options: enterAnimations,
			control: { type: 'select' },
			description: 'Utilitaire joué quand l’élément entre dans le DOM, via `animate.enter`.',
			table: { category: 'story' },
		},
		leave: {
			options: leaveAnimations,
			control: { type: 'select' },
			description: 'Utilitaire joué avant que l’élément ne quitte le DOM, via `animate.leave`.',
			table: { category: 'story' },
		},
		visible: { table: { disable: true } },
	},
	args: {
		enter: 'FadeIn',
		leave: 'FadeOut',
		visible: true,
	},
	render: ({ enter, leave, ...args }) => ({
		props: { ...args, enterClass: `pr-u-animated${enter}`, leaveClass: `pr-u-animated${leave}` },
		template: `<button type="button" luButton (click)="visible = !visible">Afficher / masquer</button>
@if (visible) {
	<div class="demo pr-u-marginBlockStart200" [animate.enter]="enterClass" [animate.leave]="leaveClass"></div>
}`,
		styles: [
			`
			.demo {
				inline-size: 5rem;
				block-size: 5rem;
				background-color: var(--palettes-neutral-500);
				border-radius: var(--pr-t-border-radius-structure);
			}
		`,
		],
	}),
};
