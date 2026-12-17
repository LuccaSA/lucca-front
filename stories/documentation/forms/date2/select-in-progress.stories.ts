import { LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Calendar2Component, CalendarMode, luDate2Translations } from '@lucca-front/ng/date2';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { intlArgType } from '@/helpers/stories';

const meta = {
	title: 'Documentation/Forms/Date2/Calendar',
	decorators: [
		moduleMetadata({
			imports: [Calendar2Component, FormsModule],
		}),
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		}),
	],
	argTypes: {
		nextPage: {
			description: 'Événement déclenché lors de la navigation vers la page suivante du calendrier.',
			action: 'nextPage',
			control: false,
			table: { category: 'outputs', type: { summary: 'void' } },
		},
		previousPage: {
			description: 'Événement déclenché lors de la navigation vers la page précédente du calendrier.',
			action: 'previousPage',
			control: false,
			table: { category: 'outputs', type: { summary: 'void' } },
		},
		dateClicked: {
			description: 'Événement déclenché lors du clic sur une date, avec la date en paramètre.',
			action: 'dateClicked',
			control: false,
			table: { category: 'outputs', type: { summary: 'Date' } },
		},
		intl: intlArgType(luDate2Translations, 'Date2Translate'),
	},
	render: (args) => {
		return {
			props: {
				...args,
				date: new Date(),
				getDayInfo: (date: Date, mode: CalendarMode) => {
					if (mode === 'day' && date.getDate() < 8) {
						return {
							classes: ['is-selectionInProgress'],
						};
					}
					if (mode === 'day' && date.getDate() === 8) {
						return {
							classes: ['is-endInProgress'],
						};
					}

					if (mode === 'day' && date.getDate() > 15 && date.getDate() < 22) {
						return {
							classes: ['is-selectionInProgress'],
						};
					}
					if (mode === 'day' && date.getDate() === 15) {
						return {
							classes: ['is-startInProgress'],
						};
					}
					if (mode === 'day' && date.getDate() === 22) {
						return {
							classes: ['is-endInProgress'],
						};
					}

					if (mode === 'day' && date.getDate() > 26) {
						return {
							classes: ['is-selectionInProgress'],
						};
					}
					if (mode === 'day' && date.getDate() === 26) {
						return {
							classes: ['is-startInProgress'],
						};
					}

					return { classes: [] };
				},
			},
			template: `
				<div class="calendarWrapper">
					<div class="calendarWrapper-content palette-watermelon">
						<lu-calendar2 [date]="date" [getCellInfo]="getDayInfo" (dateClicked)="dateClicked($event)" (nextPage)="nextPage()" (previousPage)="previousPage()" />
					</div>
				</div>
			`,
		};
	},
} as Meta;

export default meta;

export const SelectInProgress: StoryObj<Calendar2Component> = {};
