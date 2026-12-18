import { cleanupTemplate, generateInputs, intlArgType, setStoryOptions, useControlledStoryModel } from '@/helpers/stories';
import { StoryModelDisplayComponent } from '@/helpers/story-model-display.component';
import { JsonPipe } from '@angular/common';
import { LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FORM_FIELD_SIZE, FORM_FIELD_WIDTH, FormFieldComponent } from '@lucca-front/ng/form-field';
import { CHIPS_INPUT_TYPE, ChipsInputComponent, luTextfieldTranslations } from '@lucca-front/ng/forms';
import { INLINE_MESSAGE_STATE } from '@lucca-front/ng/inline-message';
import { KbdComponent } from '@lucca-front/ng/kbd';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

type ChipsFieldStory = ChipsInputComponent & FormFieldComponent & { value: string[]; required: boolean; disabled: boolean; validateEmails: boolean };

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const meta = {
	title: 'Documentation/Forms/Fields/ChipsField/Angular',
	decorators: [
		moduleMetadata({
			imports: [ChipsInputComponent, FormFieldComponent, FormsModule, KbdComponent, StoryModelDisplayComponent, JsonPipe],
		}),
		// The story is written in French: the keys and the labels of the field follow
		applicationConfig({ providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }] }),
	],
	argTypes: {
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
			options: CHIPS_INPUT_TYPE,
			control: { type: 'select' },
			description:
				'Valide une chip avec Entrée seule (`text`), ou aussi virgule, point-virgule et espace (`email`), y compris au collage. En `email`, une liste collée avec des noms (`Dupont, Marie <marie.dupont@example.com>`) ne garde que les adresses.',
			table: { category: 'inputs', defaultValue: { summary: "'text'" } },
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
		validateEmails: {
			description: 'Exemple : passe à `isChipValid` une fonction qui vérifie que chaque valeur est une adresse e-mail.',
			table: { category: 'story' },
		},
		intl: intlArgType(luTextfieldTranslations, 'LuTextfieldLabel'),
	},
} as Meta;

export default meta;

const render: StoryObj<ChipsFieldStory>['render'] = (args) => {
	const { label, hiddenLabel, tooltip, inlineMessage, inlineMessageState, size, width, presentation, required, disabled, value, validateEmails, unkillableValues, ...inputArgs } = args;
	const model = useControlledStoryModel(value);
	return {
		props: { model, required, disabled, isChipValid: validateEmails ? isEmail : null, unkillableValues, inlineMessage, type: inputArgs.type },
		// Without a message of its own, the field explains the keys that validate a chip, which depend on its type
		// A span keeps the spaces around the keys: the content of a templated inline message is laid out with flex
		template: cleanupTemplate(`<ng-template #help>
	@if (type === 'email') {
		<span>Appuyez sur <lu-kbd keys="Enter" />, <lu-kbd keys="," />, <lu-kbd keys=";" /> ou <lu-kbd keys=" " /> pour valider chaque adresse.</span>
	} @else {
		<span>Appuyez sur <lu-kbd keys="Enter" /> pour valider chaque valeur.</span>
	}
</ng-template>
<lu-form-field [inlineMessage]="inlineMessage || help" ${generateInputs({ label, hiddenLabel, tooltip, inlineMessageState, size, width, presentation }, meta.argTypes)}>
	<lu-chips-input [(ngModel)]="model.example" [required]="required" [disabled]="disabled" [isChipValid]="isChipValid" [unkillableValues]="unkillableValues"${generateInputs(inputArgs, meta.argTypes)} />
</lu-form-field>
<pr-story-model-display>{{ model.example | json }}</pr-story-model-display>`),
	};
};

const commonArgs = {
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

export const Email: StoryObj<ChipsFieldStory> = {
	render,
	args: {
		...commonArgs,
		label: 'Destinataires',
		type: 'email',
		unkillableValues: ['contact@example.com'],
		value: ['marie.dupont@example.com', 'paul.martin@example', 'contact@example.com'],
		validateEmails: true,
	},
};

// Free values may contain commas and spaces: a text field keeps them in the chip
export const Text: StoryObj<ChipsFieldStory> = {
	render,
	argTypes: {
		validateEmails: { table: { disable: true } },
	},
	args: {
		...commonArgs,
		label: 'Mots-clés',
		type: 'text',
		unkillableValues: [],
		value: ['Paris, 15e', 'Télétravail', '3,5 jours'],
		validateEmails: false,
	},
};
