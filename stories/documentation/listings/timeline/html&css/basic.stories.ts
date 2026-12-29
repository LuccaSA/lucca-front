import { Meta } from '@storybook/angular-vite';

const STATES = {
	warning: { label: 'En retard', palette: 'warning', detail: 'À réaliser par Marie Bragoulet avant le 18/03/2026' },
	critical: { label: 'En erreur', palette: 'error', detail: 'Échec le 18/03/2026' },
} as const;

export default {
	title: 'Documentation/Listings/Timeline/HTML&CSS/Basic',
	argTypes: {
		state: {
			control: 'select',
			options: [null, 'warning', 'critical'],
			description: 'Applied to the current step.',
			table: { category: 'story' },
		},
	},
	render: ({ state }: { state: keyof typeof STATES | null }) => {
		const current = state ? STATES[state] : null;
		const stateClass = state === 'critical' ? ' is-critical' : '';
		const badge = current ? ` <span class="statusBadge mod-M palette-${current.palette}">${current.label}</span>` : '';
		const detail = current?.detail ?? 'À réaliser par Marie Bragoulet avant le 18/03/2026';
		return {
			template: `<div class="timeline2">
	<ol class="timeline2-list">
		<li class="timeline2-step is-past">
			<button type="button" class="timeline2-step-label">Réception<span class="pr-u-mask">, terminée</span></button>
		</li>
		<li class="timeline2-step is-past">
			<button type="button" class="timeline2-step-label">Validation<span class="pr-u-mask">, terminée</span></button>
		</li>
		<li class="timeline2-step is-current${stateClass}" aria-current="step">
			<span class="timeline2-step-label">Confirmation${badge}</span>
			<p class="timeline2-step-detail">${detail}</p>
			<div class="timeline2-step-description">La banque a refusé le prélèvement : les fonds du compte sont insuffisants.</div>
			<button type="button" class="button mod-S">Relancer le prélèvement</button>
		</li>
		<li class="timeline2-step is-future">
			<button type="button" class="timeline2-step-label">Paiement<span class="pr-u-mask">, à venir</span></button>
		</li>
		<li class="timeline2-step is-future">
			<button type="button" class="timeline2-step-label">Virement<span class="pr-u-mask">, à venir</span></button>
		</li>
	</ol>
</div>`,
		};
	},
} as Meta;

export const Basic = { args: { state: null } };
