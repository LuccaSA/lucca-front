import { cleanupTemplate, generateInputs, intlArgType, setStoryOptions } from '@/helpers/stories';
import { StoryModelDisplayComponent } from '@/helpers/story-model-display.component';
import { LOCALE_ID } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { FORM_FIELD_SIZE, FORM_FIELD_WIDTH, FormFieldComponent } from '@lucca-front/ng/form-field';
import { luMultilanguageInputTranslations, MultilanguageInputComponent, MultilanguageTranslation } from '@lucca-front/ng/forms';
import { INLINE_MESSAGE_STATE } from '@lucca-front/ng/inline-message';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { useState } from 'storybook/preview-api';

const meta = {
	title: 'Documentation/Forms/Fields/MultilanguageField/Angular',
	decorators: [
		moduleMetadata({
			imports: [MultilanguageInputComponent, FormFieldComponent, ReactiveFormsModule, BrowserAnimationsModule, StoryModelDisplayComponent, FormsModule],
		}),
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		}),
	],
	argTypes: {
		disabled: {
			control: {
				type: 'boolean',
			},
			description: 'Désactive le champ.',
			table: { category: 'story' },
		},
		label: {
			control: {
				type: 'text',
			},
			description: 'Modifie le label du champ.',
			table: { category: 'inputs (form-field)' },
		},
		required: {
			control: {
				type: 'boolean',
			},
			description: 'Marque le champ comme obligatoire.',
			table: { category: 'inputs (formControl)' },
		},
		size: {
			options: setStoryOptions(FORM_FIELD_SIZE),
			control: {
				type: 'select',
			},
			description: 'Modifie la taille du champ.',
			table: { category: 'inputs (form-field)' },
		},
		hiddenLabel: {
			description: 'Masque le label en le conservant dans le DOM pour les lecteurs d’écran',
			table: { category: 'inputs (form-field)' },
		},
		inlineMessage: {
			control: {
				type: 'text',
			},
			description: 'Ajoute un texte descriptif (aide, erreur, etc.) sous le champ de formulaire.',
			table: { category: 'inputs (form-field)' },
		},
		inlineMessageState: {
			options: setStoryOptions(INLINE_MESSAGE_STATE),
			control: {
				type: 'select',
			},
			description: 'Modifie l’état de l’inline message.',
			table: { category: 'inputs (form-field)', defaultValue: { summary: 'null' } },
		},
		placeholder: {
			description: 'Modifie le placeholder au champ.',
			table: { category: 'inputs' },
		},
		tooltip: {
			if: { arg: 'hiddenLabel', truthy: false },
			description: 'Affiche une icône (?) associée à une info-bulle.',
			table: { category: 'inputs (form-field)' },
		},
		openOnFocus: {
			description: 'Ouvre le panel automatiquement au focus du champ.',
			table: { category: 'inputs' },
		},
		width: {
			options: setStoryOptions(FORM_FIELD_WIDTH),
			control: {
				type: 'select',
			},
			description: 'Applique une largeur fixe au champ. À n’utiliser que lorsque la grille de formulaire n’est pas adaptée.',
			table: { category: 'inputs (form-field)' },
		},
		autocomplete: {
			control: {
				type: 'text',
			},
			description: 'Modifie l’attribut autocomplete des champs input.',
			table: { category: 'inputs', defaultValue: { summary: 'off' } },
		},
		presentation: {
			description: '[v21.1] Transforme le champ de formulaire en donnée textuelle non éditable.',
			table: { category: 'inputs (form-field)' },
		},
		hasNoInvariant: {
			description: "[v21.3] Supprime la notion d'invariant du champ, nécessite d'être associé à un Validateur required et l'utilisation de `displayLocale`.",
			table: { category: 'inputs' },
		},
		hasAIButtons: {
			description: "[v21.3] Ajoute les boutons 'translate with ai', qui émettent la locale à traduire via l'output `translateWithAI`",
			table: { category: 'inputs' },
		},
		displayLocale: {
			name: '↳ displayLocale',
			if: { arg: 'hasNoInvariant', truthy: true },
			control: { type: 'text' },
			description: '[v21.3] Locale à utiliser comme valeur affichée dans le champ en version collapsed lorsque `hasNoInvariant` est active.',
			table: { category: 'inputs' },
		},
		translateWithAI: {
			description: '[v21.3] Événement déclenché au clic sur un bouton « translate with AI » (<code>hasAIButtons</code>), avec la locale à traduire.',
			action: 'translateWithAI',
			control: false,
			table: { category: 'outputs', type: { summary: 'string' } },
		},
		intl: intlArgType(luMultilanguageInputTranslations, 'LuMultilanguageInputTranslations'),
	},
} as Meta;

export default meta;

export const Basic: StoryObj<
	MultilanguageInputComponent &
		FormFieldComponent & {
			disabled: boolean;
			required: boolean;
		}
> = {
	render: (args) => {
		const { label, hiddenLabel, tooltip, inlineMessage, inlineMessageState, size, width, presentation, disabled, displayLocale, translateWithAI, ...inputArgs } = args;
		// Same lifetime as useStoryModel: kept across control changes, rebuilt when the story is remounted.
		const [formControl] = useState(
			() =>
				new FormControl<MultilanguageTranslation[]>([
					{
						cultureCode: 'invariant',
						value: 'Invariant value',
					},
					{
						cultureCode: 'fr-FR',
						value: 'Valeur en français',
					},
					{
						cultureCode: 'en-US',
						value: 'English value',
					},
					{
						cultureCode: 'de-DE',
						value: 'Wert auf Deutsch',
					},
				]),
		);
		if (disabled) {
			formControl.disable();
		} else {
			formControl.enable();
		}
		return {
			props: {
				formControl,
				onTranslateWithAI: (locale: string) => translateWithAI?.(locale),
			},
			template: cleanupTemplate(`<lu-form-field${generateInputs(
				{
					label,
					hiddenLabel,
					tooltip,
					inlineMessage,
					inlineMessageState,
					size,
					width,
					presentation,
				},
				meta.argTypes,
			)}>
	<lu-multilanguage-input [formControl]="formControl"${generateInputs({ ...inputArgs, displayLocale: inputArgs.hasNoInvariant ? displayLocale : null }, meta.argTypes)} (translateWithAI)="onTranslateWithAI($event)" />
</lu-form-field>
<pr-story-model-display>{{ formControl.value | json }}</pr-story-model-display>`),
		};
	},
	args: {
		disabled: false,
		label: 'Label',
		required: true,
		hiddenLabel: false,
		inlineMessage: 'Helper text',
		inlineMessageState: null,
		placeholder: 'Placeholder',
		tooltip: 'Je suis un message d’aide',
		openOnFocus: false,
		presentation: false,
		autocomplete: 'off',
		hasNoInvariant: false,
		hasAIButtons: false,
		displayLocale: 'en-US',
	},
};
