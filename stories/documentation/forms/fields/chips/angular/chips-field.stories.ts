import { cleanupTemplate, generateInputs, intlArgType, setStoryOptions, useControlledStoryModel } from '@/helpers/stories';
import { StoryModelDisplayComponent } from '@/helpers/story-model-display.component';
import { JsonPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FORM_FIELD_SIZE, FORM_FIELD_WIDTH, FormFieldComponent } from '@lucca-front/ng/form-field';
import { CHIPS_INPUT_TYPE, ChipsInputComponent, ChipsInputType, luTextfieldTranslations } from '@lucca-front/ng/forms';
import { INLINE_MESSAGE_STATE } from '@lucca-front/ng/inline-message';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

type ChipsFieldStory = ChipsInputComponent & FormFieldComponent & { value: string[]; required: boolean; disabled: boolean; validateEmails: boolean };

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

// The keys that validate a chip depend on the type of the field
const HELP: Record<ChipsInputType, string> = {
	text: 'Appuyez sur Entrée pour valider chaque valeur.',
	email: 'Appuyez sur Entrée, virgule, point-virgule ou espace pour valider chaque adresse.',
};

const meta = {
	title: 'Documentation/Forms/Fields/ChipsField/Angular',
	decorators: [
		moduleMetadata({
			imports: [ChipsInputComponent, FormFieldComponent, FormsModule, StoryModelDisplayComponent, JsonPipe],
		}),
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
			options: setStoryOptions(FORM_FIELD_SIZE),
			control: { type: 'select' },
			description: 'Modifie la taille du champ.',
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
			description: 'Marque le champ comme obligatoire.',
			table: { category: 'inputs (ngModel)' },
		},
		disabled: {
			description: 'Désactive le champ.',
			table: { category: 'inputs (ngModel)' },
		},
		type: {
			options: CHIPS_INPUT_TYPE,
			control: { type: 'select' },
			description: 'Valide une chip avec EntrÃ©e seule (`text`), ou aussi virgule, point-virgule et espace (`email`), y compris au collage.',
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

export const Basic: StoryObj<ChipsFieldStory> = {
	render: (args) => {
		const { label, hiddenLabel, tooltip, inlineMessage, inlineMessageState, size, width, presentation, required, disabled, value, validateEmails, unkillableValues, ...inputArgs } = args;
		const model = useControlledStoryModel(value);
		// Without a message of its own, the story explains the keys of the selected type
		const message = inlineMessage || HELP[inputArgs.type ?? 'text'];
		return {
			props: { model, required, disabled, isChipValid: validateEmails ? isEmail : null, unkillableValues },
			template: cleanupTemplate(`<lu-form-field ${generateInputs({ label, hiddenLabel, tooltip, inlineMessage: message, inlineMessageState, size, width, presentation }, meta.argTypes)}>
	<lu-chips-input [(ngModel)]="model.example" [required]="required" [disabled]="disabled" [isChipValid]="isChipValid" [unkillableValues]="unkillableValues"${generateInputs(inputArgs, meta.argTypes)} />
</lu-form-field>
<pr-story-model-display>{{ model.example | json }}</pr-story-model-display>`),
		};
	},
	args: {
		label: 'Destinataires',
		hiddenLabel: false,
		tooltip: '',
		inlineMessage: '',
		inlineMessageState: null,
		presentation: false,
		required: true,
		disabled: false,
		type: 'email',
		placeholder: '',
		hasClearer: true,
		unkillableValues: ['contact@example.com'],
		value: ['marie.dupont@example.com', 'paul.martin@example', 'contact@example.com'],
		validateEmails: true,
	},
};
