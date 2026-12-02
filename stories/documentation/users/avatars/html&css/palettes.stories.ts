import { Meta, StoryObj } from '@storybook/angular-vite';

export default {
	title: 'Documentation/Users/Avatar/HTML&CSS/Palettes',
	argTypes: {},
} as Meta;

const palettes = [
	'kiwi',
	'cucumber',
	'mint',
	'lagoon',
	'blueberry',
	'lavender',
	'dragonfruit',
	'raspberry',
	'watermelon',
	'coral',
	'cacao',
	'pumpkin',
	'pineapple',
	'lime',
	'grape',
	'glacier',
];

function getTemplate(): string {
	return palettes
		.map(
			(palette) => `<span class="avatar" translate="no">
	<span class="avatar-picture palette-${palette}">
		<span class="avatar-picture-initials">AB</span>
	</span>
</span>`,
		)
		.join('\n');
}

const Template = () => ({
	template: getTemplate(),
});

export const Palettes: StoryObj = {
	args: {},
	render: Template,
};

Palettes.parameters = {
	docs: {
		description: {
			story:
				'Une classe `palette-*` sur `.avatar-picture` colore le fond et les initiales avec l’une des 16 palettes décoratives, même quand l’application ne charge pas la palette. Le composant Angular la choisit à partir du nom de l’utilisateur. **Déprécié** : une couleur de fond en style en ligne garde des initiales blanches, sans garantir leur contraste.',
		},
	},
};
