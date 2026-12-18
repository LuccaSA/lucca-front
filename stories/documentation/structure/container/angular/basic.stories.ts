import { cleanupTemplate, generateInputs, setStoryOptions } from '@/helpers/stories';
import { CONTAINER_SIZE, ContainerComponent } from '@lucca-front/ng/container';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

const meta = {
	title: 'Documentation/Structure/Container/Angular/Basic',
	argTypes: {
		center: {
			description: 'Centre horizontalement le container.',
			table: { category: 'inputs' },
		},
		overflow: {
			description: 'Laisse le container s’élargir selon son contenu au lieu de se réduire. Utile pour un contenu plus large que l’écran.',
			table: { category: 'inputs' },
		},
		max: {
			description: 'Définit la largeur maximale du container.',
			options: setStoryOptions(CONTAINER_SIZE),
			control: {
				type: 'select',
			},
			table: { category: 'inputs' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [ContainerComponent],
		}),
	],
	render: (args) => {
		const { ...inputs } = args;
		return {
			styles: [
				`.fakeContent {
		background-color: var(--pr-t-elevation-surface-raised);
		border: 1px solid var(--palettes-neutral-50);
		padding: var(--pr-t-spacings-150);
		align-items: center;
		justify-content: center;
		display: flex;
		flex-direction: column;
		color: var(--palettes-brand-700);
		font-family: monospace;
		white-space: nowrap;
		border-radius: var(--pr-t-border-radius-default);
	}`,
			],
			template: cleanupTemplate(
				`
<lu-container${generateInputs(inputs, meta.argTypes)}>
	<div class="fakeContent">container</div>
</lu-container>
<lu-container>
	<div class="fakeContent">container</div>
</lu-container>
<lu-container>
	<div class="fakeContent">container</div>
</lu-container>
`,
			),
		};
	},
} as Meta;

export default meta;

export const Basic: StoryObj<ContainerComponent> = {
	args: {
		center: false,
		overflow: false,
	},
};
