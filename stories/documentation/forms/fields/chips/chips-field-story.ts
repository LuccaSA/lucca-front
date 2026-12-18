// Shared by the Email and Text stories of the ChipsField. Not a story file: every export of a story file would become a story.
import { cleanupTemplate, generateInputs, intlArgType, setStoryOptions, useControlledStoryModel } from '@/helpers/stories';
import { StoryModelDisplayComponent } from '@/helpers/story-model-display.component';
import { JsonPipe } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FORM_FIELD_SIZE, FORM_FIELD_WIDTH, FormFieldComponent } from '@lucca-front/ng/form-field';
import { ChipsInputComponent, ChipsInputType, luTextfieldTranslations } from '@lucca-front/ng/forms';
import { INLINE_MESSAGE_STATE } from '@lucca-front/ng/inline-message';
import { KbdComponent } from '@lucca-front/ng/kbd';
import { applicationConfig, ArgTypes, Decorator, moduleMetadata, StoryObj } from '@storybook/angular-vite';

export type ChipsFieldStory = ChipsInputComponent & FormFieldComponent & { value: string[]; required: boolean; disabled: boolean; validateEmails: boolean };

export const chipsFieldDecorators: Decorator[] = [
	moduleMetadata({
		imports: [ChipsInputComponent, FormFieldComponent, FormsModule, KbdComponent, StoryModelDisplayComponent, JsonPipe],
	}),
	// The stories are written in French: the keys and the labels of the field follow
	applicationConfig({ providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }] }),
];

export const chipsFieldArgTypes: Partial<ArgTypes<ChipsFieldStory>> = {
	label: {
		description: 'Modifie le label du champ.',
		table: { category: 'inputs (form-field)' },
	},
	hiddenLabel: {
		description: 'Masque le label en le conservant dans le DOM pour les lecteurs d’écran.',
		table: { category: 'inputs (form-field)' },
	},
	tooltip: {
		type: 'string',
		if: { arg: 'hiddenLabel', truthy: false },
		description: 'Affiche une icône (?) associée à une info-bulle.',
		table: { category: 'inputs (form-field)' },
	},
	size: {
		// The field has no XS size
		options: setStoryOptions(FORM_FIELD_SIZE.filter((size) => size !== 'XS')),
		control: { type: 'select' },
		description: 'Modifie la taille du champ : M ou S.',
		table: { category: 'inputs (form-field)' },
	},
	width: {
		options: setStoryOptions(FORM_FIELD_WIDTH),
		control: { type: 'select' },
		description: 'Applique une largeur fixe au champ.',
		table: { category: 'inputs (form-field)' },
	},
	inlineMessage: {
		description: 'Ajoute un texte descriptif sous le champ. Il est conseillé d’y préciser comment valider une saisie.',
		table: { category: 'inputs (form-field)' },
	},
	inlineMessageState: {
		options: setStoryOptions(INLINE_MESSAGE_STATE),
		control: { type: 'select' },
		description: 'Modifie l’état de l’inline message.',
		table: { category: 'inputs (form-field)', defaultValue: { summary: 'null' } },
	},
	presentation: {
		description: 'Affiche le champ en mode présentation.',
		table: { category: 'inputs (form-field)' },
	},
	required: {
		description: 'Marque le champ comme obligatoire. En signal forms, ajouter `minLength(path, 1)` : `required` accepte une liste vide.',
		table: { category: 'inputs (ngModel)' },
	},
	disabled: {
		description: 'Désactive le champ.',
		table: { category: 'inputs (ngModel)' },
	},
	type: {
		// Each story shows one type, written in its template
		control: false,
		description:
			'Touches qui valident une chip : Entrée seule (`text`), ou aussi virgule, point-virgule et espace (`email`). Une liste collée est découpée sur les retours à la ligne et les tabulations, et en `email` aussi sur ces touches ; une liste avec des noms (`Dupont, Marie <marie.dupont@example.com>`) n’y garde que les adresses.',
		table: { category: 'inputs', type: { summary: "'text' | 'email'" }, defaultValue: { summary: "'text'" } },
	},
	placeholder: {
		description: 'Texte affiché dans le champ tant que rien n’est saisi.',
		table: { category: 'inputs' },
	},
	hasClearer: {
		description: 'Affiche un bouton qui supprime toutes les chips effaçables.',
		table: { category: 'inputs' },
	},
	unkillableValues: {
		control: { type: 'object' },
		description: 'Valeurs affichées sous forme de chips non effaçables. Elles doivent faire partie de la valeur du champ.',
		table: { category: 'inputs', type: { summary: 'readonly string[]' } },
	},
	isChipValid: {
		control: false,
		description: 'Indique si une valeur est valide. Une valeur refusée reste dans la valeur, en chip en erreur : à filtrer à l’envoi.',
		table: { category: 'inputs', type: { summary: '((value: string) => boolean) | null' } },
	},
	value: {
		control: { type: 'object' },
		description: 'Valeur initiale du champ.',
		table: { category: 'story' },
	},
	intl: intlArgType(luTextfieldTranslations, 'LuTextfieldLabel'),
};

export const chipsFieldArgs = {
	hiddenLabel: false,
	tooltip: '',
	inlineMessage: '',
	inlineMessageState: null,
	presentation: false,
	required: true,
	disabled: false,
	placeholder: '',
	hasClearer: true,
};

/**
 * Renders the field with the given help message, written as a template: without a message of its own, the field explains the keys that validate a chip.
 * A span keeps the spaces around the keys: the content of a templated inline message is laid out with flex.
 */
export function chipsFieldRender(
	type: ChipsInputType,
	help: string,
	argTypes: Partial<ArgTypes<ChipsFieldStory>>,
	isChipValid: ((value: string) => boolean) | null = null,
): StoryObj<ChipsFieldStory>['render'] {
	return (args) => {
		const { label, hiddenLabel, tooltip, inlineMessage, inlineMessageState, size, width, presentation, required, disabled, value, validateEmails, unkillableValues, type: _type, ...inputArgs } = args;
		const model = useControlledStoryModel(value);
		return {
			props: { model, required, disabled, isChipValid: validateEmails ? isChipValid : null, unkillableValues, inlineMessage },
			template: cleanupTemplate(`<ng-template #help>
	<span>${help}</span>
</ng-template>
<lu-form-field [inlineMessage]="inlineMessage || help" ${generateInputs({ label, hiddenLabel, tooltip, inlineMessageState, size, width, presentation }, argTypes)}>
	<lu-chips-input type="${type}" [(ngModel)]="model.example" [required]="required" [disabled]="disabled"${isChipValid ? ' [isChipValid]="isChipValid"' : ''} [unkillableValues]="unkillableValues"${generateInputs(inputArgs, argTypes)} />
</lu-form-field>

<pr-story-model-display>{{ model.example | json }}</pr-story-model-display>`),
		};
	};
}
