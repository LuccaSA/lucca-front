import { ButtonComponent } from '@lucca-front/ng/button';
import { TimelineComponent, TimelineStepComponent } from '@lucca-front/ng/timeline';
import { LOCALE_ID } from '@angular/core';
import { applicationConfig, Meta, moduleMetadata } from '@storybook/angular-vite';
import { cleanupTemplate, generateInputs } from '@/helpers/stories';

const meta: Meta = {
	title: 'Documentation/Listings/Timeline/Angular/Basic',
	argTypes: {
		horizontal: {
			control: 'boolean',
			table: { category: 'inputs' },
		},
		current: {
			control: { type: 'number', min: 1, max: 8 },
			table: { category: 'inputs' },
		},
		collapsable: {
			control: 'boolean',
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
	render: ({ state, ...args }) => {
		return {
			props: {
				date: new Date(2026, 2, 18),
				pastDate: new Date(2026, 2, 12),
				receivedOn: new Date(2026, 2, 2),
			},
			template: cleanupTemplate(`<lu-timeline${generateInputs(args, meta.argTypes)}>
	<lu-timeline-step label="Réception" automatic [date]="receivedOn" />
	<lu-timeline-step label="Validation" assignee="Paul Martin" [date]="pastDate" description="Le dossier a été validé sans réserve." />
	<lu-timeline-step label="Confirmation" assignee="Marie Bragoulet"${generateInputs({ state }, meta.argTypes)} [date]="date" description="La banque a refusé le prélèvement : les fonds du compte sont insuffisants.">
		<button type="button" luButton size="S">Relancer le prélèvement</button>
	</lu-timeline-step>
	<lu-timeline-step label="Paiement" assignee="Marie Bragoulet" />
	<lu-timeline-step label="Virement" />
</lu-timeline>`),
		};
	},
};

export default meta;

export const Basic = { args: { horizontal: false, current: 3, collapsable: false, state: null } };

export const Collapsable = {
	render: ({ state, ...args }) => ({
		props: {
			date: new Date(2026, 2, 18),
			pastDate: new Date(2026, 2, 12),
			receivedOn: new Date(2026, 2, 2),
		},
		template: cleanupTemplate(`<lu-timeline${generateInputs(args, meta.argTypes)}>
	<lu-timeline-step label="Réception" automatic [date]="receivedOn" />
	<lu-timeline-step label="Contrôle" automatic [date]="receivedOn" />
	<lu-timeline-step label="Rapprochement" assignee="Paul Martin" [date]="pastDate" />
	<lu-timeline-step label="Validation" assignee="Paul Martin" [date]="pastDate" description="Le dossier a été validé sans réserve." />
	<lu-timeline-step label="Confirmation" assignee="Marie Bragoulet"${generateInputs({ state }, meta.argTypes)} [date]="date" />
	<lu-timeline-step label="Paiement" assignee="Marie Bragoulet" />
	<lu-timeline-step label="Compensation" />
	<lu-timeline-step label="Réception des fonds" />
</lu-timeline>`),
	}),
	args: { horizontal: false, current: 5, collapsable: true, state: null },
};
