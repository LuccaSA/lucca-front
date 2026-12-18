import { SKELETON_TEXT_ALIGN, SKELETON_TEXT_STYLE, SkeletonTextComponent } from '@lucca-front/ng/skeleton';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { generateInputs, setStoryOptions } from '@/helpers/stories';

const meta = {
	title: 'Documentation/Loaders/Skeleton/Skeleton Text',
	component: SkeletonTextComponent,
	argTypes: {
		lines: {
			control: {
				type: 'number',
				min: 1,
			},
			description: 'Définit le nombre de lignes.',
			table: { category: 'inputs', defaultValue: { summary: '1' } },
		},
		textStyle: {
			options: [...SKELETON_TEXT_STYLE],
			control: {
				type: 'select',
			},
			description: 'Applique aux lignes la typographie d’une taille de texte ou d’un titre.',
			table: { category: 'inputs', defaultValue: { summary: 'bodyM' } },
		},
		width: {
			// Any CSS length is accepted; the story offers a few examples, empty keeps the default behavior
			options: setStoryOptions(['random', '25%', '50%', '75%', '100%']),
			control: {
				type: 'select',
			},
			description:
				'Applique une largeur à chaque ligne : longueur CSS (ex. 50%), ou « random » pour une largeur aléatoire entre 33 et 66 %. Sans valeur, une ligne seule prend toute la largeur ; plusieurs lignes imitent un paragraphe (largeurs aléatoires, dernière ligne plus courte).',
			table: { category: 'inputs', type: { summary: "'random' | string" } },
		},
		align: {
			options: [...SKELETON_TEXT_ALIGN],
			control: {
				type: 'select',
			},
			description: 'Aligne horizontalement les lignes.',
			table: { category: 'inputs', defaultValue: { summary: 'start' } },
		},
		dark: {
			control: {
				type: 'boolean',
			},
			description: 'Applique un style foncé pour un usage sur fond gris.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
	},
	// Boolean inputs are written as bare attributes (`dark`), and default values are left out
	render: (args) => ({
		props: args,
		// `lines` is a number, its default summary a string: drop it explicitly at 1
		template: `<lu-skeleton-text${generateInputs({ ...args, lines: args['lines'] === 1 ? undefined : args['lines'] }, meta.argTypes)} />`,
	}),
} as Meta;

export default meta;

export const Template: StoryObj<SkeletonTextComponent & { lines: number; dark: boolean }> = {
	args: {
		lines: 1,
		dark: false,
	},
};
