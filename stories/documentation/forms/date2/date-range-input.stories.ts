import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import {
	CALENDAR_MODE,
	CalendarShortcut,
	DATE2_CLEAR_BEHAVIOR,
	DATE_FORMAT_CONST,
	DateRange,
	DateRangeInputComponent,
	luDate2Translations,
	PremadeShortcuts,
	validDateRange,
} from '@lucca-front/ng/date2';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

import { cleanupTemplate, generateInputs, intlArgType, setStoryOptions } from '../../../helpers/stories';
import { StoryModelDisplayComponent } from '../../../helpers/story-model-display.component';

export default {
	title: 'Documentation/Forms/Date2/DateRangeInput',
	component: DateRangeInputComponent,
	decorators: [
		moduleMetadata({
			imports: [DateRangeInputComponent, StoryModelDisplayComponent, FormFieldComponent],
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
		hideToday: {
			control: 'boolean',
			description: 'Retire la mise en valeur de la date du jour.',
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
		selected: {
			description: 'Définit une période sélectionnée.',
			table: { category: 'inputs' },
		},
		hideWeekend: {
			description: 'Retire l’effet grisé visible sur les jours du week-end.',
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
			description: 'Modifie le placeholder au champ.',
			table: { category: 'inputs' },
		},
		shortcuts: {
			description: 'Définit une liste de sélection rapide de périodes',
			table: { category: 'inputs' },
		},
		hasTodayButton: {
			description: 'Ajoute un bouton pour sélectionner la date du jour.',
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
	render: (args, { argTypes }) => {
		const { selected, min, max, focusedDate, presentation, ...flags } = args;
		const minValue = args['format'] === 'date' ? new Date(args['min']) : new Date(args['min'] ?? 0)?.toISOString().substring(0, 10);
		const maxValue = args['format'] === 'date' ? new Date(args['max']) : new Date(args['max'] ?? 0)?.toISOString().substring(0, 10);
		const focusedDateValue = args['format'] === 'date' ? new Date(args['focusedDate']) : new Date(args['focusedDate'] ?? 0)?.toISOString().substring(0, 10);
		return {
			props: {
				...args,
				selected,
				min: args['min'] ? minValue : null,
				max: args['max'] ? maxValue : null,
				focusedDate: args['focusedDate'] ? focusedDateValue : null,
			},
			template: cleanupTemplate(`<lu-form-field label="Date range input example" inlineMessage="Inline message example" ${generateInputs({ presentation }, argTypes)}>
				<lu-date-range-input [(value)]="selected" [min]="min" [max]="max" [focusedDate]="focusedDate" ${generateInputs(flags, argTypes)} (panelOpened)="panelOpened()" (panelClosed)="panelClosed()" />
			</lu-form-field>

			<pr-story-model-display>{{ selected | json }}</pr-story-model-display>`),
		};
	},
} as Meta;

export const Basic: StoryObj<DateRangeInputComponent & { selected: DateRange; presentation: boolean }> = {
	args: {
		hideToday: false,
		hideWeekend: false,
		clearable: false,
		clearBehavior: 'clear',
		widthAuto: false,
		mode: 'day',
		format: 'date',
		presentation: false,
		selected: { start: new Date(), end: null },
	},
};

const shortcutsStr =
	"[\n	{\n		label: 'Since start of week',\n		range: PremadeShortcuts['SinceStartOfWeek']('fr'),\n	},\n	{\n		label: 'Last week',\n		range: PremadeShortcuts['LastWeek']('fr'),\n	},\n	{\n		label: 'Last month',\n		range: PremadeShortcuts['LastMonth']('fr'),\n	},\n]";

export const WithShortcuts: StoryObj<DateRangeInputComponent & { selected: DateRange; presentation: boolean }> = {
	render: (args: any, { argTypes }) => {
		const { min, max, selected, presentation, ...flags } = args;
		return {
			props: {
				...args,
				selected,
				min: min ? new Date(min) : null,
				max: max ? new Date(max) : null,
				shortcuts: [
					{
						label: 'Since start of week',
						range: PremadeShortcuts['SinceStartOfWeek']('fr'),
					},
					{
						label: 'Last week',
						range: PremadeShortcuts['LastWeek']('fr'),
					},
					{
						label: 'Last month',
						range: PremadeShortcuts['LastMonth']('fr'),
					},
				] as CalendarShortcut[],
				shortcutsStr,
			},

			template: cleanupTemplate(`
			<lu-form-field label="Date range input example" inlineMessage="Inline message example" ${generateInputs({ presentation }, argTypes)}>
				<lu-date-range-input [(value)]="selected" [min]="min" [max]="max" [shortcuts]="shortcuts" ${generateInputs(flags, argTypes)} (panelOpened)="panelOpened()" (panelClosed)="panelClosed()" />
			</lu-form-field>

			<pr-story-model-display>{{ selected | json }}</pr-story-model-display>`),
		};
	},
	args: {
		hideToday: false,
		hideWeekend: false,
		clearable: false,
		clearBehavior: 'clear',
		widthAuto: false,
		mode: 'day',
		presentation: false,
		selected: { start: new Date(), end: null },
	},
};

@Component({
	selector: 'date-range-input-signal-forms-story',
	imports: [DateRangeInputComponent, FormFieldComponent, FormField, StoryModelDisplayComponent, JsonPipe],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-form-field label="Période" inlineMessage="Les deux bornes doivent être des dates valides">
			<lu-date-range-input [formField]="form.period" />
		</lu-form-field>
		<pr-story-model-display>{{ form().value() | json }}</pr-story-model-display>
	`,
})
class DateRangeInputSignalFormsStory {
	readonly model = signal<{ period: DateRange | null }>({ period: null });
	readonly form = form(this.model, (p) => {
		validDateRange(p.period);
	});
}

export const SignalForms: StoryObj = {
	parameters: {
		docs: {
			description: {
				story:
					'Pilotage par signal forms : `lu-date-range-input` implémente `FormValueControl<DateRange | null>` et se branche sur un champ via la directive `[formField]`. Une borne saisie qui n’est pas une date est vidée et remonte une parse error de kind `date` sur le champ, sans validator à déclarer. Les autres validations (`validDateRange` pour les dates invalides écrites par le code…) sont déclarées dans le schema du `form()`.',
			},
		},
	},
	render: () => ({
		moduleMetadata: { imports: [DateRangeInputSignalFormsStory] },
		template: `<date-range-input-signal-forms-story />`,
	}),
};
