import { ButtonComponent } from '@lucca-front/ng/button';
import { TimelineComponent, TimelineStepComponent } from '@lucca-front/ng/timeline';
import { Meta, moduleMetadata } from '@storybook/angular-vite';
import { cleanupTemplate } from '@/helpers/stories';

export default {
	title: 'Documentation/Listings/Timeline/Angular/Basic',
	argTypes: {
		current: {
			control: { type: 'number', min: 1, max: 5 },
			table: { category: 'inputs' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [TimelineComponent, TimelineStepComponent, ButtonComponent],
		}),
	],
	render: (args) => {
		return {
			props: {
				...args,
				date: new Date(2026, 2, 18),
			},
			template: cleanupTemplate(`<lu-timeline [current]="current">
	<lu-timeline-step label="Réception" />
	<lu-timeline-step label="Validation" />
	<lu-timeline-step label="Confirmation" assignee="Marie Bragoulet" [date]="date" description="La banque a refusé le prélèvement : les fonds du compte sont insuffisants.">
		<button type="button" luButton="outlined" size="S">Relancer le prélèvement</button>
	</lu-timeline-step>
	<lu-timeline-step label="Paiement" />
	<lu-timeline-step label="Virement" />
</lu-timeline>`),
		};
	},
} as Meta;

export const Basic = { args: { current: 3 } };
