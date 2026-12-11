import { SKELETON_SHAPE, SKELETON_SHAPE_SIZE, SkeletonShapeComponent } from '@lucca-front/ng/skeleton';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { generateInputs } from '@/helpers/stories';

const meta = {
	title: 'Documentation/Loaders/Skeleton/Skeleton Shape',
	component: SkeletonShapeComponent,
	argTypes: {
		shape: {
			options: [...SKELETON_SHAPE],
			control: {
				type: 'select',
			},
			description: 'Modifie la forme du composant.',
			table: { category: 'inputs', defaultValue: { summary: 'square' } },
		},
		size: {
			options: [...SKELETON_SHAPE_SIZE],
			control: {
				type: 'select',
			},
			description: 'Modifie la taille du composant.',
			table: { category: 'inputs', defaultValue: { summary: 'M' } },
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
		template: `<lu-skeleton-shape${generateInputs(args, meta.argTypes)} />`,
	}),
} as Meta;

export default meta;

export const Template: StoryObj<SkeletonShapeComponent & { dark: boolean }> = {
	args: {
		dark: false,
	},
};
