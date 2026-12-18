import { Meta, StoryObj } from '@storybook/angular-vite';
import { chipsFieldHtml, chipsFieldHtmlArgTypes, ChipsFieldHtmlStory, kbd, kbdEnter } from '../../chips-field-html';

export default {
	title: 'Documentation/Forms/Fields/ChipsField/Email/HTML&CSS',
	argTypes: chipsFieldHtmlArgTypes,
} as Meta;

export const Basic: StoryObj<ChipsFieldHtmlStory> = {
	args: { S: false, invalid: false, disabled: false },
	render: (args) => ({
		props: args,
		template: chipsFieldHtml(args, {
			label: 'Destinataires',
			chips: [{ value: 'marie.dupont@example.com' }, { value: 'paul.martin@example', critical: true }, { value: 'contact@example.com', unkillable: true }],
			help: `Appuyez sur ${kbdEnter}, ${kbd(',')}, ${kbd(';')} ou ${kbd('Espace')} pour valider chaque adresse.`,
		}),
	}),
};
