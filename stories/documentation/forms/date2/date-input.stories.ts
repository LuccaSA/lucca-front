import { LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CALENDAR_MODE, DATE2_CLEAR_BEHAVIOR, DATE_FORMAT_CONST, DateInputComponent, luDate2Translations } from '@lucca-front/ng/date2';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { IconComponent } from '@lucca-front/ng/icon';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

import { generateInputs, intlArgType, setStoryOptions } from '../../../helpers/stories';
import { StoryModelDisplayComponent } from '../../../helpers/story-model-display.component';

const meta = {
	title: 'Documentation/Forms/Date2/DateInput',
	decorators: [
		moduleMetadata({
			imports: [DateInputComponent, FormsModule, IconComponent, StoryModelDisplayComponent, FormFieldComponent],
		}),
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		}),
	],
	argTypes: {
		min: {
			control: 'date',
			description: 'Définit une date minimum de sélection.',
			table: { category: 'inputs' },
		},
		max: {
			control: 'date',
			description: 'Définit une date maximum de sélection.',
			table: { category: 'inputs' },
		},
		selected: {
			control: 'date',
			description: 'Date sélectionnée, liée via `ngModel`.',
			table: { category: 'ngModel' },
		},
		hideToday: {
			control: 'boolean',
			description: 'Retire la mise en valeur de la date du jour.',
			table: { category: 'inputs' },
		},
		hasTodayButton: {
			control: 'boolean',
			description: 'Ajoute un bouton pour sélectionner la date du jour.',
			table: { category: 'inputs' },
		},
		clearable: {
			control: 'boolean',
			description: 'Ajoute un bouton de suppression lorsqu’une date est sélectionnée.',
			table: { category: 'inputs' },
		},
		clearBehavior: {
			control: 'select',
			options: setStoryOptions(DATE2_CLEAR_BEHAVIOR),
			description: '[v20.1] Change le comportement au clic sur la croix de suppression',
			table: { category: 'inputs', defaultValue: { summary: 'clear' } },
		},
		format: {
			control: 'select',
			options: setStoryOptions(DATE_FORMAT_CONST),
			description: 'Modifie le format de date.',
			table: { category: 'inputs', defaultValue: { summary: 'date' } },
		},
		mode: {
			control: 'select',
			options: setStoryOptions(CALENDAR_MODE),
			description: "Modifie le mode de sélection à la semaine, au mois ou à l'année.",
			table: { category: 'inputs', defaultValue: { summary: 'day' } },
		},
		calendarMode: {
			control: 'select',
			options: setStoryOptions(CALENDAR_MODE),
			description: 'Vue affichée par le calendrier à l’ouverture (jour, mois ou année), indépendamment du mode de sélection. Vaut `mode` par défaut. Two-way.',
			table: { category: 'models', type: { summary: 'CalendarMode | null' } },
		},
		humanized: {
			control: 'boolean',
			description:
				'[v22.0] Affiche la date sélectionnée en langage naturel lorsque le champ n’a pas le focus : « Hier », « Aujourd’hui » ou « Demain » en mode `day`, « Mars 2026 » en mode `month`. Les autres dates, ainsi que les modes `week` et `year`, conservent leur format numérique. La saisie reste toujours numérique.',
			table: { category: 'inputs' },
		},
		focusedDate: {
			control: 'date',
			description: 'Définit la date préselectionnée à l’ouverture du calendrier.',
			table: { category: 'inputs' },
		},
		widthAuto: {
			control: 'boolean',
			description: 'Applique une pleine largeur au composant.',
			table: { category: 'inputs' },
		},
		autocomplete: {
			control: 'select',
			options: ['off', 'on'],
			description: 'Applique une valeur d’autocomplete au champ.',
			table: { category: 'inputs', defaultValue: { summary: 'off' } },
		},
		placeholder: {
			control: 'text',
			description: 'Modifie le placeholder du champ. Par défaut, le format de date localisé.',
			table: { category: 'inputs' },
		},
		ranges: {
			control: false,
			description: 'Périodes à mettre en valeur dans le calendrier.',
			table: { category: 'inputs', type: { summary: 'readonly DateRange[] | readonly DateRangeInput[]' } },
		},
		getCellInfo: {
			control: false,
			description: 'Fonction appelée pour chaque cellule du calendrier afin de personnaliser son statut : classes, désactivation, sélection.',
			table: { category: 'inputs', type: { summary: '(day: Date, mode: CalendarMode) => CellStatus' } },
		},
		disableOverflow: {
			description: 'Empêche la sélection des jours du mois précédent ou suivant visibles sur le mois en cours.',
			table: { category: 'inputs' },
		},
		hideOverflow: {
			description: 'Masque les jours du mois précédent ou suivant visibles sur le mois en cours.',
			if: { arg: 'mode', neq: 'week' },
			table: { category: 'inputs' },
		},
		hideWeekend: {
			description: 'Retire l’effet grisé visible sur les jours du week-end.',
			table: { category: 'inputs' },
		},
		presentation: {
			description: '[v21.1] Transforme le champ de formulaire en donnée textuelle non éditable.',
			table: { category: 'inputs (form-field)' },
		},
		panelOpened: {
			description: "Événement déclenché à l'ouverture du calendrier.",
			action: 'panelOpened',
			control: false,
			table: { category: 'outputs', type: { summary: 'void' } },
		},
		panelClosed: {
			description: 'Événement déclenché à la fermeture du calendrier.',
			action: 'panelClosed',
			control: false,
			table: { category: 'outputs', type: { summary: 'void' } },
		},
		intl: intlArgType(luDate2Translations, 'Date2Translate'),
	},
	render: (args) => {
		// `selected` is the ngModel value: keep it out of the generated inputs
		const { min, max, focusedDate, presentation, selected: _selected, ...flags } = args;
		const selected = args['selected'] ? new Date(args['selected']) : null;
		const defaultDate = args['format'] === 'date' ? selected : selected?.toISOString().substring(0, 10);
		const minValue = args['format'] === 'date' ? new Date(args['min']) : new Date(args['min'] ?? 0)?.toISOString().substring(0, 10);
		const maxValue = args['format'] === 'date' ? new Date(args['max']) : new Date(args['max'] ?? 0)?.toISOString().substring(0, 10);
		const focusedDateValue = args['format'] === 'date' ? new Date(args['focusedDate']) : new Date(args['focusedDate'] ?? 0)?.toISOString().substring(0, 10);
		return {
			props: {
				...args,
				selected: defaultDate,
				min: args['min'] ? minValue : null,
				max: args['max'] ? maxValue : null,
				focusedDate: args['focusedDate'] ? focusedDateValue : null,
			},
			template: `
			<lu-form-field label="Date input example" inlineMessage="Inline message example"${generateInputs({ presentation }, meta.argTypes)}>
				<lu-date-input [(ngModel)]="selected" [min]="min" [max]="max" [focusedDate]="focusedDate"${generateInputs(flags, meta.argTypes)} (panelOpened)="panelOpened()" (panelClosed)="panelClosed()" />
			</lu-form-field>

			<pr-story-model-display>{{ selected }}</pr-story-model-display>
			`,
		};
	},
} as Meta;

export default meta;

export const Basic: StoryObj<DateInputComponent & { selected: Date; presentation: boolean }> = {
	args: {
		disableOverflow: false,
		hideOverflow: false,
		hideToday: false,
		hideWeekend: false,
		clearable: false,
		clearBehavior: 'clear',
		widthAuto: false,
		humanized: false,
		mode: 'day',
		format: 'date',
		presentation: false,
		// Underlying ngModel
		selected: new Date(),
	},
};

export const StartFromYear: StoryObj<DateInputComponent & { selected: Date; presentation: boolean }> = {
	args: {
		disableOverflow: false,
		hideOverflow: false,
		hideToday: false,
		hideWeekend: false,
		clearable: false,
		clearBehavior: 'clear',
		widthAuto: false,
		humanized: false,
		mode: 'day',
		calendarMode: 'year',
		format: 'date',
		presentation: false,
		// Underlying ngModel
		selected: null,
	},
};

export const Humanized: StoryObj<DateInputComponent & { selected: Date; presentation: boolean }> = {
	args: {
		disableOverflow: false,
		hideOverflow: false,
		hideToday: false,
		hideWeekend: false,
		clearable: false,
		clearBehavior: 'clear',
		widthAuto: false,
		humanized: true,
		mode: 'day',
		format: 'date',
		presentation: false,
		// Underlying ngModel
		selected: new Date(),
	},
};

export const Week: StoryObj<DateInputComponent & { selected: Date; presentation: boolean }> = {
	name: 'Week',
	args: {
		disableOverflow: false,
		hideOverflow: false,
		hideToday: false,
		hideWeekend: false,
		clearable: false,
		clearBehavior: 'clear',
		widthAuto: false,
		humanized: false,
		mode: 'week',
		format: 'date',
		presentation: false,
		selected: null,
		focusedDate: 1784678400000,
	},
};
