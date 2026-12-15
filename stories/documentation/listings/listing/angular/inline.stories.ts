import { HiddenArgType, PaletteAllArgType } from '@/helpers/common-arg-types';
import { generateInputs, setStoryOptions } from '@/helpers/stories';

import { IconsList } from '@/stories/icons-list';
import { LISTING_SIZE, ListingComponent, ListingItemComponent, ListingSize } from '@lucca-front/ng/listing';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

interface ListingBasicStory {
	checklist: boolean;
	icons: boolean;
	type: string;
	palette: string;
	defaultIcon: string;
	icon: string;
}

export default {
	title: 'Documentation/Listings/Listing/Angular/Inline',
	component: ListingComponent,

	decorators: [
		moduleMetadata({
			imports: [ListingComponent, ListingItemComponent],
		}),
	],

	render: (args: ListingBasicStory) => {
		const argTypes = Template.argTypes;
		const { type, checklist, icons, defaultIcon, icon, palette, ...inputs } = args;
		const checklistParam = args.type === 'checklist' ? ` checklist` : ``;
		const iconsParam = args.type === 'icons' ? ` icons` : ``;
		const iconParam = args.type === 'icons' ? ` icon="${args.icon}"` : ``;
		const defaultIconParam = args.type === 'icons' ? ` defaultIcon="${defaultIcon}"` : ``;
		const paletteParam = palette ? ` palette="${palette}"` : ``;
		return {
			template: `<lu-listing inline${checklistParam}${iconsParam}${defaultIconParam}${paletteParam}${generateInputs(inputs, argTypes)}>
	<lu-listing-item>Lorem ipsum</lu-listing-item>
	<lu-listing-item${iconParam}>Lorem ipsum dolor sit amet</lu-listing-item>
	<lu-listing-item>Lorem ipsum dolor sit</lu-listing-item>
	<lu-listing-item>Lorem</lu-listing-item>
	<lu-listing-item>Lorem ipsum dolor</lu-listing-item>
	<lu-listing-item>Lorem ipsum dolor sit amet</lu-listing-item>
</lu-listing>`,
		};
	},
} as Meta;

export const Template: StoryObj<Omit<ListingComponent, 'size'> & ListingItemComponent & { type: string; size: ListingSize | '' }> = {
	argTypes: {
		type: {
			options: ['', 'checklist', 'icons'],
			control: {
				type: 'select',
			},
			description: 'Modifie le type de liste (checklist, icônes, etc.)',
			table: { category: 'inputs' },
		},
		palette: {
			...PaletteAllArgType,
			if: { arg: 'type', truthy: true },
			description: 'Modifie la couleur des icônes.',
			table: { category: 'inputs' },
		},
		checklist: HiddenArgType,
		icons: HiddenArgType,
		defaultIcon: {
			options: IconsList.map((i) => i.icon),
			control: {
				type: 'select',
			},
			if: { arg: 'type', eq: 'icons' },
			description: 'Modifie l’icône par défaut.',
			table: { category: 'inputs' },
		},
		icon: {
			options: IconsList.map((i) => i.icon),
			control: {
				type: 'select',
			},
			if: { arg: 'type', eq: 'icons' },
			description: 'Modifie l’icône d’un élément de la liste.',
			table: { category: 'inputs' },
		},
		divider: {
			description: 'Ajoute un séparateur vertical entre les éléments.',
			table: { category: 'inputs' },
		},
		size: {
			options: setStoryOptions(LISTING_SIZE),
			control: {
				type: 'select',
			},
			description: 'Modifie la taille du composant.',
			table: { category: 'inputs' },
		},
	},

	args: {
		type: '',
		divider: false,
		ordered: false,
		orderedFancy: false,
		reversed: false,
		defaultIcon: 'heart',
		icon: 'foodCroissant',
		size: '',
	},
};
