import { TimelineComponent, TimelineStepComponent } from '@lucca-front/ng/timeline';
import { Meta, moduleMetadata } from '@storybook/angular-vite';
import { cleanupTemplate } from '@/helpers/stories';

export default {
	title: 'Documentation/Listings/Timeline/Angular/Basic',
	argTypes: {},
	decorators: [
		moduleMetadata({
			imports: [TimelineComponent, TimelineStepComponent],
		}),
	],
	render: (args) => {
		return {
			props: {
				...args,
			},
			template: cleanupTemplate(`<lu-timeline>
	<lu-timeline-step label="Step 1" />
	<lu-timeline-step label="Step 2" />
	<lu-timeline-step label="Step 3" />
</lu-timeline>`),
		};
	},
} as Meta;

export const Basic = { args: {} };
