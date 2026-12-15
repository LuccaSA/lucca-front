import { CdkDrag, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { LOCALE_ID } from '@angular/core';
import { BubbleIconComponent } from '@lucca-front/ng/bubble-icon';
import { ButtonComponent } from '@lucca-front/ng/button';
import { CARD_HEADING_LEVEL, CARD_SIZE, CardActionDirective, CardComponent, CardWrapperComponent } from '@lucca-front/ng/card';
import { ReorderDirective, ReorderEvent, ReorderItemLabelDirective } from '@lucca-front/ng/reorder';
import { applicationConfig, Meta, moduleMetadata } from '@storybook/angular-vite';
import { generateInputs, setStoryOptions } from '@/helpers/stories';
import { IconsList } from '@/stories/icons-list';

interface CardArgs {
	heading: string;
	content: string;
	action: 'link' | 'button';
	disabled: boolean;
}

interface CardBasicStory extends CardArgs {
	headingLevel: number;
	size: string;
	bubbleIcon: string;
	richContent: boolean;
	wrapper: boolean;
	grid: boolean;
	plain: boolean;
	cards: number;
	wrapperHeadingLevel: number;
	wrapperSize: string;
	wrapperAction: boolean;
	dragAndDrop: boolean;
	luReorder?: (event: ReorderEvent) => void;
}

const defaultCardArgs: CardArgs = { heading: 'Title', content: 'Card content', action: 'link', disabled: false };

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
			if: { arg: 'wrapper', truthy: false },
			table: { category: 'inputs', defaultValue: { summary: '3' } },
		},
		size: {
			type: 'string',
			description: 'Taille de la carte.',
			options: ['M', ...CARD_SIZE],
			control: {
				type: 'select',
			},
			if: { arg: 'wrapper', truthy: false },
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
		wrapper: {
			type: 'boolean',
			description: 'Place plusieurs cartes dans un `lu-card-wrapper`.',
			table: { category: 'lu-card-wrapper' },
		},
		cards: {
			type: 'number',
			name: '↳ cards',
			description: 'Nombre de cartes dans le `lu-card-wrapper`.',
			control: {
				type: 'range',
				min: 0,
				max: 10,
				step: 1,
			},
			if: { arg: 'wrapper' },
			table: { category: 'lu-card-wrapper' },
		},
		grid: {
			type: 'boolean',
			name: '↳ grid',
			description: 'Affiche les cartes en colonnes au lieu de les empiler.',
			if: { arg: 'wrapper' },
			table: { category: 'lu-card-wrapper' },
		},
		plain: {
			type: 'boolean',
			name: '↳ plain',
			description: 'Retire le fond et le padding autour des cartes.',
			if: { arg: 'wrapper' },
			table: { category: 'lu-card-wrapper' },
		},
		wrapperHeadingLevel: {
			type: 'number',
			name: '↳ headingLevel',
			description: 'Niveau de titre de toutes les cartes, prioritaire sur celui de chaque carte.',
			options: CARD_HEADING_LEVEL,
			control: {
				type: 'select',
			},
			if: { arg: 'wrapper' },
			table: { category: 'lu-card-wrapper' },
		},
		wrapperSize: {
			type: 'string',
			name: '↳ size',
			description: 'Taille de toutes les cartes, prioritaire sur celle de chaque carte.',
			options: ['M', ...CARD_SIZE],
			control: {
				type: 'select',
			},
			if: { arg: 'wrapper' },
			table: { category: 'lu-card-wrapper' },
		},
		wrapperAction: {
			type: 'boolean',
			name: '↳ action',
			description: 'Ajoute un bouton portant `cardWrapperAction` après les cartes.',
			if: { arg: 'wrapper' },
			table: { category: 'lu-card-wrapper' },
		},
		dragAndDrop: {
			type: 'boolean',
			name: '↳ drag and drop',
			description: 'Rend les cartes déplaçables avec `luReorder` : chaque carte affiche une poignée.',
			if: { arg: 'wrapper' },
			table: { category: 'lu-card-wrapper' },
		},
		luReorder: {
			type: 'function',
			description: 'Événement déclenché lorsqu’une carte est déplacée, à la souris, depuis le menu de sa poignée ou au clavier.',
			action: 'luReorder',
			control: false,
			table: { category: 'outputs', type: { summary: 'ReorderEvent' } },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [CardComponent, CardActionDirective, CardWrapperComponent, BubbleIconComponent, ButtonComponent, CdkDropList, CdkDrag, ReorderDirective, ReorderItemLabelDirective],
		}),
		applicationConfig({ providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }] }),
	],
	render: ({ headingLevel, size, bubbleIcon, richContent, wrapper, grid, plain, cards, wrapperHeadingLevel, wrapperSize, wrapperAction, dragAndDrop, luReorder, ...cardArgs }: CardBasicStory) => {
		const cardInputs = wrapper ? '' : generateInputs({ headingLevel: `${headingLevel}`, size }, meta.argTypes);
		const draggable = wrapper && dragAndDrop;
		const getCardTemplate = ({ heading, content, action, disabled }: CardArgs) => {
			const bubbleIconAttr = !richContent && bubbleIcon ? ` bubbleIcon="${bubbleIcon}"` : '';
			const headerStartTemplate = richContent
				? `
	<lu-bubble-icon cardHeaderStartSlot icon="app" bubbleDirection="left" />`
				: '';
			const hrefAttr = disabled ? '' : ' href="#"';
			const disabledAttr = disabled ? ' disabled' : '';
			const actionTemplate = action === 'button' ? `<button type="button" luCardAction${disabledAttr}>${heading}</button>` : `<a${hrefAttr} luCardAction>${heading}</a>`;
			const contentTemplate = content
				? `
	${content}`
				: '';
			const dragAttrs = draggable ? ` cdkDrag [luReorderItemLabel]="card.title"` : '';
			return `<lu-card${cardInputs}${dragAttrs}${bubbleIconAttr}>${headerStartTemplate}
	${actionTemplate}${contentTemplate}
</lu-card>`;
		};
		const gridAttr = grid ? ' grid' : '';
		// In columns, the cards wrap: the CDK sorts them on both axes
		const dropListAttrs = draggable ? ` cdkDropList${grid ? ' cdkDropListOrientation="mixed"' : ''} luReorder (luReorder)="onReorder($event)"` : '';
		// Tracked by id: the editable heading can repeat another title
		const cardItems = Array.from({ length: cards }, (_, index) => ({ id: index, title: index === 0 ? cardArgs.heading : `${defaultCardArgs.heading} ${index + 1}` }));
		const plainAttr = plain ? ' plain' : '';
		// The defaults (level 3, size M) render like a wrapper without these inputs
		const wrapperHeadingLevelAttr = wrapperHeadingLevel !== 3 ? ` headingLevel="${wrapperHeadingLevel}"` : '';
		const wrapperSizeAttr = wrapperSize !== 'M' ? ` size="${wrapperSize}"` : '';
		const wrapperActionTemplate = wrapperAction
			? `
    <button type="button" luButton cardWrapperAction>Button</button>`
			: '';
		// Draggable cards are rendered from a list, so that moving one reorders it
		const cardsTemplate = draggable
			? `    @for (card of cardItems; track card.id) {
${getCardTemplate({ ...cardArgs, heading: '{{ card.title }}' }).replace(/^/gm, '        ')}
    }`
			: Array.from({ length: cards }, (_, index) => getCardTemplate(index === 0 ? cardArgs : defaultCardArgs))
					.map((card) => card.replace(/^/gm, '    '))
					.join('\n');
		return {
			props: {
				cardItems,
				onReorder: (event: ReorderEvent) => {
					moveItemInArray(cardItems, event.previousIndex, event.currentIndex);
					luReorder?.(event);
				},
			},
			template: wrapper
				? `<lu-card-wrapper${gridAttr}${plainAttr}${wrapperHeadingLevelAttr}${wrapperSizeAttr}${dropListAttrs}>
${cardsTemplate}${wrapperActionTemplate}
</lu-card-wrapper>`
				: getCardTemplate(cardArgs),
		};
	},
} as Meta;

export default meta;

export const Basic = {
	args: {
		...defaultCardArgs,
		headingLevel: 3,
		size: 'M',
		bubbleIcon: '',
		wrapper: false,
		cards: 3,
		grid: false,
		plain: false,
		wrapperHeadingLevel: 3,
		wrapperSize: 'M',
		wrapperAction: false,
		dragAndDrop: false,
		richContent: false,
	},
};
