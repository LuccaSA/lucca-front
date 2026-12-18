import { Meta, StoryObj } from '@storybook/angular-vite';
import { chipsFieldArgs, chipsFieldArgTypes, chipsFieldDecorators, chipsFieldRender, ChipsFieldStory } from '../../chips-field-story';

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const argTypes = {
	...chipsFieldArgTypes,
	validateEmails: {
		description: 'Exemple : passe à `isChipValid` une fonction qui vérifie que chaque valeur est une adresse e-mail.',
		table: { category: 'story' },
	},
};

export default {
	title: 'Documentation/Forms/Fields/ChipsField/Email/Angular',
	decorators: chipsFieldDecorators,
	argTypes,
} as Meta;

// Comma, semicolon and space validate an address, which contains none of them
export const Basic: StoryObj<ChipsFieldStory> = {
	render: chipsFieldRender('email', 'Appuyez sur <lu-kbd keys="Enter" />, <lu-kbd keys="," />, <lu-kbd keys=";" /> ou <lu-kbd keys=" " /> pour valider chaque adresse.', argTypes, isEmail),
	args: {
		...chipsFieldArgs,
		label: 'Destinataires',
		unkillableValues: ['contact@example.com'],
		value: ['marie.dupont@example.com', 'paul.martin@example', 'contact@example.com'],
		validateEmails: true,
	},
};
