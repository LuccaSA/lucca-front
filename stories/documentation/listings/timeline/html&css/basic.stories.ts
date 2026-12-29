import { Meta } from '@storybook/angular-vite';

export default {
	title: 'Documentation/Listings/Timeline/HTML&CSS/Basic',
	argTypes: {},
	render: () => {
		return {
			template: `<div class="timeline2">
	<div class="timeline2-step">Step 1</div>
	<div class="timeline2-step">Step 2</div>
	<div class="timeline2-step">Step 3</div>
</div>`,
		};
	},
} as Meta;

export const Basic = {};
