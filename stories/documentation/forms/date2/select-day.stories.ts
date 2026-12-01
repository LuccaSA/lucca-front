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
				currentMonth: new Date(),
				getDayInfo: (date: Date, mode: CalendarMode) => {
					if (mode === 'day' && date.getDate() === 10 && date.getMonth() === new Date().getMonth()) {
						return {
							selected: true,
						};
					}
					if (mode === 'day' && date.getDate() === 17 && date.getMonth() === new Date().getMonth()) {
						return {
							disabled: true,
						};
					}
					if (mode === 'day' && date.getDate() === 2 && date.getMonth() === new Date().getMonth()) {
						return {
							selected: true,
							label: 'I am green',
							classes: ['palette-mint'],
						};
					}
					return { classes: [] };
				},
			},
			template: `
				<lu-calendar2 [hideToday]="false" [showOverflow]="true" [enableOverflow]="true" [getCellInfo]="getDayInfo" [date]="currentMonth" mode="day" (dateClicked)="dateClicked($event)" (nextPage)="nextPage()" (previousPage)="previousPage()" />
			`,
		};
	},
} as Meta;

export default meta;

export const SelectDay: StoryObj<Calendar2Component> = {};
