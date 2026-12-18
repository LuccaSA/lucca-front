import { Meta, StoryObj } from '@storybook/angular-vite';
import { chipsFieldHtml, chipsFieldHtmlArgTypes, ChipsFieldHtmlStory, kbdEnter } from '../../chips-field-html';

export default {
	title: 'Documentation/Forms/Fields/ChipsField/Text/HTML&CSS',
	argTypes: chipsFieldHtmlArgTypes,
} as Meta;

export const Basic: StoryObj<ChipsFieldHtmlStory> = {
	args: { S: false, invalid: false, disabled: false },
	render: (args) => ({
		props: args,
		template: chipsFieldHtml(args, {
			label: 'Mots-clés',
			chips: [{ value: 'Paris, 15e' }, { value: 'Télétravail' }, { value: '3,5 jours' }],
			help: `Appuyez sur ${kbdEnter} pour valider chaque valeur.`,
		}),
	}),
};
