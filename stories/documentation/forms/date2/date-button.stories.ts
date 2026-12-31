import { LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BUTTON_SIZE } from '@lucca-front/ng/button';
import { CALENDAR_MODE, DATE_FORMAT_CONST, DateButtonComponent, luDate2Translations } from '@lucca-front/ng/date2';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { lightFormat } from 'date-fns';

import { cleanupTemplate, generateInputs, intlArgType, setStoryOptions } from '../../../helpers/stories';
import { StoryModelDisplayComponent } from '../../../helpers/story-model-display.component';

const meta = {
	title: 'Documentation/Forms/Date2/DateButton',
	decorators: [
		moduleMetadata({
			imports: [DateButtonComponent, FormsModule, StoryModelDisplayComponent],
		}),
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		}),
	],
	argTypes: {
		size: {
			control: 'select',
			options: setStoryOptions(BUTTON_SIZE),
			description: '[v22.3] Modifie la taille du composant.',
			table: { category: 'inputs', defaultValue: { summary: 'M' } },
		},
		mode: {
			control: 'select',
			options: setStoryOptions(CALENDAR_MODE),
			description: '[v22.3] Modifie le mode de sélection à la semaine, au mois ou à l’année.',
			table: { category: 'inputs', defaultValue: { summary: 'day' } },
		},
		format: {
			control: 'select',
			options: setStoryOptions(DATE_FORMAT_CONST),
			description: '[v22.3] Modifie le format de date.',
			table: { category: 'inputs', defaultValue: { summary: 'date' } },
		},
		min: {
			control: 'date',
			description: '[v22.3] Définit une date minimum de sélection.',
			table: { category: 'inputs' },
		},
		max: {
			control: 'date',
			description: '[v22.3] Définit une date maximum de sélection.',
			table: { category: 'inputs' },
		},
		hideWeekend: {
			control: 'boolean',
			description: '[v22.3] Retire l’effet grisé visible sur les jours du week-end.',
			table: { category: 'inputs' },
		},
		getCellInfo: {
			control: false,
			description: '[v22.3] Fonction appelée pour chaque cellule du calendrier afin de personnaliser son statut.',
			table: { category: 'inputs', type: { summary: '(day: Date, mode: CalendarMode) => CellStatus' } },
		},
		selected: {
			control: 'date',
			description: 'Date sélectionnée, liée via `ngModel`.',
			table: { category: 'ngModel' },
		},
		intl: intlArgType(luDate2Translations, 'Date2Translate'),
	},
	render: ({ min, max, selected, ...flags }) => {
		const toValue = (date: number | Date | null | undefined) => (date ? new Date(date) : null);
		const selectedDate = toValue(selected);
		return {
			props: {
				min: toValue(min),
				max: toValue(max),
				selected: flags['format'] === 'date-iso' ? selectedDate && lightFormat(selectedDate, 'yyyy-MM-dd') : selectedDate,
			},
			template: cleanupTemplate(`<lu-date-button [(ngModel)]="selected" [min]="min" [max]="max"${generateInputs(flags, meta.argTypes)} />

<pr-story-model-display>{{ selected }}</pr-story-model-display>`),
		};
	},
} as Meta;

export default meta;

export const Basic: StoryObj<DateButtonComponent & { selected: Date }> = {
	args: {
		size: 'M',
		mode: 'day',
		format: 'date',
		hideWeekend: false,
		selected: new Date(2024, 8, 16),
	},
};
