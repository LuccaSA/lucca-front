import { Meta, StoryObj } from '@storybook/angular-vite';
import { chipsFieldArgs, chipsFieldArgTypes, chipsFieldDecorators, chipsFieldRender, ChipsFieldStory } from '../../chips-field-story';

export default {
	title: 'Documentation/Forms/Fields/ChipsField/Text/Angular',
	decorators: chipsFieldDecorators,
	argTypes: chipsFieldArgTypes,
} as Meta;

// Free values may contain commas and spaces: only Enter validates a chip
export const Basic: StoryObj<ChipsFieldStory> = {
	render: chipsFieldRender('text', 'Appuyez sur <lu-kbd keys="Enter" /> pour valider chaque valeur.', chipsFieldArgTypes),
	args: {
		...chipsFieldArgs,
		label: 'Mots-clés',
		unkillableValues: [],
		value: ['Paris, 15e', 'Télétravail', '3,5 jours'],
	},
};
