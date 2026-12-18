import { LOCALE_ID } from '@angular/core';
import { BubbleIconComponent } from '@lucca-front/ng/bubble-icon';
import { CARD_HEADING_LEVEL, CARD_SIZE, CardActionDirective, CardComponent } from '@lucca-front/ng/card';
import { applicationConfig, Meta, moduleMetadata } from '@storybook/angular-vite';
import { generateInputs, setStoryOptions } from '@/helpers/stories';
import { IconsList } from '@/stories/icons-list';
import { CardTemplateArgs, defaultCardArgs, getCardTemplate } from './card-template';

interface CardBasicStory extends CardTemplateArgs {
	headingLevel: number;
	size: string;
	bubbleIcon: string;
	richContent: boolean;
}

const meta = {
	title: 'Documentation/Structure/Card2/Angular/Basic',
	argTypes: {
		headingLevel: {
			type: 'number',
			description: 'Niveau de titre de la carte.',
			options: CARD_HEADING_LEVEL,
			control: {
				type: 'select',
			},
			table: { category: 'inputs', defaultValue: { summary: '3' } },
		},
		size: {
			type: 'string',
			description: 'Taille de la carte.',
			options: ['M', ...CARD_SIZE],
			control: {
				type: 'select',
			},
			table: { category: 'inputs', defaultValue: { summary: 'M' } },
		},
		bubbleIcon: {
			type: 'string',
			options: setStoryOptions(IconsList.filter((i) => !i.deprecated).map((i) => i.icon)),
			control: { type: 'select' },
			description: 'Icône décorative dans une bulle avant le titre. Pour un autre contenu, projeter un élément `cardHeaderStartSlot`.',
			if: { arg: 'richContent', truthy: false },
			table: { category: 'inputs' },
		},
		heading: {
			type: 'string',
			description: 'Texte du lien ou du bouton `luCardAction`, qui sert de titre à la carte. Obligatoire.',
			control: {
				type: 'text',
			},
			table: { category: 'story' },
		},
		content: {
			type: 'string',
			description: 'Contenu projeté sous le titre. Facultatif : entourer un contenu conditionnel d’un `@if`.',
			control: {
				type: 'text',
			},
			table: { category: 'story' },
		},
		action: {
			type: 'string',
			description: 'Élément portant `luCardAction`.',
			options: ['link', 'button'],
			control: {
				type: 'select',
			},
			table: { category: 'story' },
		},
		disabled: {
			type: 'boolean',
			description: 'Désactive l’action : retire le `href` du lien, ou ajoute l’attribut natif `disabled` au bouton.',
			table: { category: 'story' },
		},
		richContent: {
			type: 'boolean',
			description: 'Remplace `bubbleIcon` par un contenu projeté avec `cardHeaderStartSlot` : une bulle orientée autrement, un autre visuel.',
			table: { category: 'story' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [CardComponent, CardActionDirective, BubbleIconComponent],
		}),
		applicationConfig({ providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }] }),
	],
	render: ({ headingLevel, size, bubbleIcon, richContent, ...cardArgs }: CardBasicStory) => {
		// `M` is the rendering without a size: the input only takes `S`
		const cardInputs = generateInputs({ headingLevel: `${headingLevel}`, size: size === 'M' ? null : size }, meta.argTypes);
		const bubbleIconAttr = !richContent && bubbleIcon ? ` bubbleIcon="${bubbleIcon}"` : '';
		const headerStart = richContent ? '<lu-bubble-icon cardHeaderStartSlot icon="app" bubbleDirection="left" />' : '';
		return {
			template: getCardTemplate(cardArgs, `${cardInputs}${bubbleIconAttr}`, headerStart),
		};
	},
} as Meta<CardBasicStory>;

export default meta;

export const Basic = {
	args: {
		...defaultCardArgs,
		headingLevel: 3,
		size: 'M',
		bubbleIcon: '',
		richContent: false,
	},
};
