import { generateInputs, setStoryOptions } from '@/helpers/stories';
import { HIGHLIGHT_SECTION_BUBBLE, HIGHLIGHT_SECTION_ILLUSTRATION, HIGHLIGHT_SECTION_PALETTE, HIGHLIGHT_SECTION_THEME, HighlightSectionComponent } from '@lucca-front/ng/highlight-section';
import { Meta, moduleMetadata } from '@storybook/angular-vite';

const meta = {
	title: 'Documentation/Structure/Highlight section/Angular/Basic',
	argTypes: {
		theme: {
			options: setStoryOptions(HIGHLIGHT_SECTION_THEME),
			control: {
				type: 'select',
			},
			table: { category: 'inputs', defaultValue: { summary: 'white' } },
		},
		palette: {
			options: setStoryOptions(HIGHLIGHT_SECTION_PALETTE),
			control: {
				type: 'select',
			},
			description: 'Applique une palette de couleurs au composant.',
			table: { category: 'inputs', defaultValue: { summary: 'lucca' } },
		},
		bubbleStart: {
			options: setStoryOptions(HIGHLIGHT_SECTION_BUBBLE),
			control: {
				type: 'select',
			},
			description: 'Sans valeur, aucune bulle se sera affichée.',
			table: { category: 'inputs' },
		},
		bubbleEnd: {
			options: setStoryOptions(HIGHLIGHT_SECTION_BUBBLE),
			control: {
				type: 'select',
			},
			description: 'Sans valeur, aucune bulle se sera affichée.',
			table: { category: 'inputs' },
		},
		illustration: {
			options: setStoryOptions(HIGHLIGHT_SECTION_ILLUSTRATION),
			control: {
				type: 'select',
			},
			description: 'Il est également possible de renseigner une URL.',
			table: { category: 'inputs' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [HighlightSectionComponent],
		}),
	],
	render: (args) => {
		const { theme, ...otherArgs } = args;
		const themeParam = theme !== 'white' && theme !== '' && theme !== undefined ? ` theme="${theme}"` : ``;
		return {
			template: `<lu-highlight-section${themeParam}${generateInputs(otherArgs, meta.argTypes)}>Content</lu-highlight-section>`,
		};
	},
} as Meta;

export default meta;

export const Basic = {
	args: {
		theme: 'light',
		bubbleStart: '',
		bubbleEnd: '',
	},
};
