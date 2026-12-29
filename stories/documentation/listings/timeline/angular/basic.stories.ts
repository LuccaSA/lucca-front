import { ButtonComponent } from '@lucca-front/ng/button';
import { TimelineComponent, TimelineStepComponent } from '@lucca-front/ng/timeline';
import { LOCALE_ID } from '@angular/core';
import { applicationConfig, Meta, moduleMetadata } from '@storybook/angular-vite';
import { cleanupTemplate } from '@/helpers/stories';

export default {
	title: 'Documentation/Listings/Timeline/Angular/Basic',
	argTypes: {
		current: {
			control: { type: 'number', min: 1, max: 5 },
			table: { category: 'inputs' },
		},
		state: {
			control: 'select',
			options: [null, 'warning', 'critical'],
			description: 'Applied to the Confirmation step, shown when it is the current step.',
			table: { category: 'inputs (TimelineStep)' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [TimelineComponent, TimelineStepComponent, ButtonComponent],
		}),
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		}),
	],
	render: (args) => {
		return {
			props: {
				...args,
				date: new Date(2026, 2, 18),
				pastDate: new Date(2026, 2, 12),
				receivedOn: new Date(2026, 2, 2),
			},
			template: cleanupTemplate(`<lu-timeline [current]="current">
	<lu-timeline-step label="Réception" automatic [date]="receivedOn" />
	<lu-timeline-step label="Validation" assignee="Paul Martin" [date]="pastDate" description="Le dossier a été validé sans réserve." />
	<lu-timeline-step label="Confirmation" assignee="Marie Bragoulet" [state]="state" [date]="date" description="La banque a refusé le prélèvement : les fonds du compte sont insuffisants.">
		<button type="button" luButton size="S">Relancer le prélèvement</button>
	</lu-timeline-step>
	<lu-timeline-step label="Paiement" assignee="Marie Bragoulet" />
	<lu-timeline-step label="Virement" />
</lu-timeline>`),
		};
	},
} as Meta;

export const Basic = { args: { current: 3, state: null } };
