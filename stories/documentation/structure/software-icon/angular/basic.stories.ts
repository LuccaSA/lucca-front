import { SOFTWARE_ICON, SOFTWARE_ICON_SIZE, SoftwareIconComponent } from '@lucca-front/ng/software-icon';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { generateInputs, setStoryOptions } from '@/helpers/stories';

const meta = {
	title: 'Documentation/Structure/Software icon/Angular/Basic',
	argTypes: {
		icon: {
			options: setStoryOptions(SOFTWARE_ICON),
			control: {
				type: 'select',
			},
			description: 'Modifie l’icône produit.',
			table: { category: 'inputs' },
		},
		size: {
			options: setStoryOptions(SOFTWARE_ICON_SIZE),
			control: {
				type: 'select',
			},
			description: 'Modifie la taille du composant.',
			table: { category: 'inputs' },
		},
		disabled: {
			control: {
				type: 'boolean',
			},
			description: 'Marque le produit comme inactif.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		iconAlt: {
			control: {
				type: 'text',
			},
			description: 'Texte alternatif de l’illustration restitué par les lecteurs d’écran.',
			table: { category: 'inputs', defaultValue: { summary: '' } },
		},
		withTooltip: {
			control: {
				type: 'boolean',
			},
			description: 'Ajoute une info-bulle qui reprend l’alternative textuelle de l’icône. (Ce paramètre est automatiquement activé quand l’icône est dans son wrapper.)',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [SoftwareIconComponent],
		}),
	],
	render: ({ disabled, size, withTooltip, ...args }) => {
		const disabledArg = disabled ? ` disabled` : ``;
		const sizeArg = size !== '' ? ` size="${size}"` : ``;
		const tooltipArg = withTooltip ? ` withTooltip` : ``;
		return {
			template: `<lu-software-icon${tooltipArg}${sizeArg}${disabledArg}${generateInputs(args, meta.argTypes)} />`,
		};
	},
} as Meta;

export default meta;

export const Basic: StoryObj<SoftwareIconComponent> = {
	args: {
		icon: 'absences',
		disabled: false,
		size: '',
		iconAlt: 'Absences',
		withTooltip: false,
	},
};
