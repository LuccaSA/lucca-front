import { CdkDrag, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { LOCALE_ID } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { CARD_HEADING_LEVEL, CARD_SIZE, CardActionDirective, CardComponent, CardWrapperComponent } from '@lucca-front/ng/card';
import { ReorderDirective, ReorderEvent, ReorderItemLabelDirective } from '@lucca-front/ng/reorder';
import { applicationConfig, Meta, moduleMetadata } from '@storybook/angular-vite';
import { defaultCardArgs, getCardTemplate } from './card-template';

interface CardWrapperStory {
	grid: boolean;
	plain: boolean;
	headingLevel: number;
	size: string;
	cards: number;
	action: boolean;
	dragAndDrop: boolean;
	luReorder?: (event: ReorderEvent) => void;
}

const meta = {
	title: 'Documentation/Structure/Card2/Angular/Wrapper',
	argTypes: {
		grid: {
			type: 'boolean',
			description: 'Affiche les cartes en colonnes au lieu de les empiler.',
			table: { category: 'inputs' },
		},
		plain: {
			type: 'boolean',
			description: 'Retire le fond et le padding autour des cartes.',
			table: { category: 'inputs' },
		},
		headingLevel: {
			type: 'number',
			description: 'Niveau de titre de toutes les cartes, prioritaire sur celui de chaque carte.',
			options: CARD_HEADING_LEVEL,
			control: {
				type: 'select',
			},
			table: { category: 'inputs' },
		},
		size: {
			type: 'string',
			description: 'Taille de toutes les cartes, prioritaire sur celle de chaque carte.',
			options: ['M', ...CARD_SIZE],
			control: {
				type: 'select',
			},
			table: { category: 'inputs' },
		},
		cards: {
			type: 'number',
			description: 'Nombre de cartes dans le `lu-card-wrapper`.',
			control: {
				type: 'range',
				min: 0,
				max: 10,
				step: 1,
			},
			table: { category: 'story' },
		},
		action: {
			type: 'boolean',
			description: 'Ajoute un bouton portant `cardWrapperAction` après les cartes.',
			table: { category: 'story' },
		},
		dragAndDrop: {
			type: 'boolean',
			name: 'drag and drop',
			description: 'Rend les cartes déplaçables avec `luReorder` : chaque carte affiche une poignée.',
			table: { category: 'story' },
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
			imports: [CardComponent, CardActionDirective, CardWrapperComponent, ButtonComponent, CdkDropList, CdkDrag, ReorderDirective, ReorderItemLabelDirective],
		}),
		applicationConfig({ providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }] }),
	],
	render: ({ grid, plain, headingLevel, size, cards, action, dragAndDrop, luReorder }: CardWrapperStory) => {
		const gridAttr = grid ? ' grid' : '';
		const plainAttr = plain ? ' plain' : '';
		// The defaults (level 3, size M) render like a wrapper without these inputs
		const headingLevelAttr = headingLevel !== 3 ? ` headingLevel="${headingLevel}"` : '';
		const sizeAttr = size !== 'M' ? ` size="${size}"` : '';
		// In columns, the cards wrap: the CDK sorts them on both axes
		const dropListAttrs = dragAndDrop ? ` cdkDropList${grid ? ' cdkDropListOrientation="mixed"' : ''} luReorder (luReorder)="onReorder($event)"` : '';
		const cardItems = Array.from({ length: cards }, (_, index) => ({ id: index, title: index === 0 ? defaultCardArgs.heading : `${defaultCardArgs.heading} ${index + 1}` }));
		const actionTemplate = action
			? `
    <button type="button" luButton cardWrapperAction>Button</button>`
			: '';
		// Draggable cards are rendered from a list, so that moving one reorders it
		const cardsTemplate = dragAndDrop
			? `    @for (card of cardItems; track card.id) {
${getCardTemplate({ ...defaultCardArgs, heading: '{{ card.title }}' }, ' cdkDrag [luReorderItemLabel]="card.title"').replace(/^/gm, '        ')}
    }`
			: cardItems
					.map((card) => getCardTemplate({ ...defaultCardArgs, heading: card.title }))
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
			template: `<lu-card-wrapper${gridAttr}${plainAttr}${headingLevelAttr}${sizeAttr}${dropListAttrs}>
${cardsTemplate}${actionTemplate}
</lu-card-wrapper>`,
		};
	},
} as Meta<CardWrapperStory>;

export default meta;

export const Wrapper = {
	args: {
		grid: false,
		plain: false,
		headingLevel: 3,
		size: 'M',
		cards: 3,
		action: false,
		dragAndDrop: false,
	},
};
