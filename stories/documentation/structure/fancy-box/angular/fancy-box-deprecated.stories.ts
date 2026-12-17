import { setStoryOptions } from '@/helpers/stories';
import { FANCY_BOX_SIZE, FancyBoxComponent } from '@lucca-front/ng/fancy-box';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { CDN_URL } from '@lucca-front/ng/core';

interface FancyBoxBasicStory {
	backgroundLeft: string;
	backgroundRight: string;
	foreground: string;
	size: string;
}

export default {
	title: 'Documentation/Structure/FancyBox/Angular/Deprecated',
	decorators: [
		moduleMetadata({
			imports: [FancyBoxComponent],
		}),
	],
	argTypes: {
		size: {
			type: 'string',
			options: setStoryOptions(FANCY_BOX_SIZE),
			control: {
				type: 'select',
			},
			description: 'Modifie la taille du composant.',
			table: { category: 'inputs' },
		},
		backgroundLeft: {
			type: 'string',
			control: {
				type: 'text',
			},
			description: '[Deprecated] Remplacé par <code>backgroundEndStart</code>. URL de l’image en arrière plan à gauche (200x160).',
			table: { category: 'deprecated 💀' },
		},
		backgroundRight: {
			type: 'string',
			control: {
				type: 'text',
			},
			description: '[Deprecated] Remplacé par <code>backgroundStartEnd</code>. URL de l’image en arrière plan à droite (200x160).',
			table: { category: 'deprecated 💀' },
		},
		foreground: {
			type: 'string',
			control: {
				type: 'text',
			},
			description: '[Deprecated] Remplacé par <code>foregroundStartEnd</code>. URL de l’image au premier plan (200x160).',
			table: { category: 'deprecated 💀' },
		},
	},
} as Meta;

function getTemplate(args: FancyBoxBasicStory): string {
	const bgLeft = args.backgroundLeft
		? `
		backgroundLeft="${args.backgroundLeft}"`
		: ``;
	const bgRight = args.backgroundRight
		? `
		backgroundRight="${args.backgroundRight}"`
		: ``;
	const fg = args.foreground
		? `
		foreground="${args.foreground}"`
		: ``;
	const sizeAttr = args.size === 'S' ? ` size="S"` : ``;

	return `
	<lu-fancy-box${sizeAttr}${bgLeft}${bgRight}${fg}>
		Content<br />Content<br />Content<br />Content<br />Content<br />Content
	</lu-fancy-box>
	`;
}

const Template = (args: FancyBoxBasicStory) => ({
	props: args,
	template: getTemplate(args),
	styles: [
		`
			:host {
				display: block;
				padding-block: var(--pr-t-spacings-400);
			}
		`,
	],
});

export const Basic: StoryObj<FancyBoxBasicStory> = {
	args: {
		backgroundLeft: `${CDN_URL}/transverse/prisme/visuals/fancy-box/background-left-plant.svg`,
		backgroundRight: `${CDN_URL}/transverse/prisme/visuals/fancy-box/background-right-candies.svg`,
		foreground: `${CDN_URL}/transverse/prisme/visuals/fancy-box/foreground-right-pizza.svg`,
	},
	render: Template,
};
