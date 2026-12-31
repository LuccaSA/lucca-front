import { Meta } from '@storybook/angular-vite';

const STATES = {
	warning: { label: 'En retard', palette: 'warning', detail: 'À réaliser par Marie Bragoulet avant le 18/03/2026' },
	critical: { label: 'En erreur', palette: 'error', detail: 'Échec le 18/03/2026' },
} as const;

export default {
	title: 'Documentation/Listings/Timeline/HTML&CSS/Basic',
	argTypes: {
		horizontal: {
			control: 'boolean',
			description: 'Adds <code>mod-horizontal</code>. Add it below the S breakpoint too: <code>lu-timeline</code> does it on its own.',
			table: { category: 'story' },
		},
		state: {
			control: 'select',
			options: [null, 'warning', 'critical'],
			description: 'Applied to the current step.',
			table: { category: 'story' },
		},
	},
	render: ({ horizontal, state }: { horizontal: boolean; state: keyof typeof STATES | null }) => {
		const current = state ? STATES[state] : null;
		const stateClass = state === 'critical' ? ' is-critical' : '';
		const badge = current ? ` <span class="statusBadge mod-M palette-${current.palette}">${current.label}</span>` : '';
		const detail = current?.detail ?? 'À réaliser par Marie Bragoulet avant le 18/03/2026';
		const indent = horizontal ? '\t\t' : '\t\t\t';
		const currentContent = [
			`<span class="timeline2-step-label">Confirmation${badge}</span>`,
			`<p class="timeline2-step-detail">${detail}</p>`,
			`<div class="timeline2-step-description">La banque a refusé le prélèvement : les fonds du compte sont insuffisants.</div>`,
			`<button type="button" class="button mod-S">Relancer le prélèvement</button>`,
		].join(`\n${indent}`);
		const currentStep = horizontal ? '<span class="timeline2-step-label">Confirmation</span>' : currentContent;
		const currentBlock = horizontal ? `\n\t<div class="timeline2-current">\n\t\t${currentContent}\n\t</div>` : '';
		return {
			template: `<div class="timeline2${horizontal ? ' mod-horizontal' : ''}">
	<ol class="timeline2-list">
		<li class="timeline2-step is-past">
			<button type="button" class="timeline2-step-label">Réception<span class="pr-u-mask">, terminée</span></button>
		</li>
		<li class="timeline2-step is-past">
			<button type="button" class="timeline2-step-label">Validation<span class="pr-u-mask">, terminée</span></button>
		</li>
		<li class="timeline2-step is-current${stateClass}" aria-current="step">
			${currentStep}
		</li>
		<li class="timeline2-step is-future">
			<button type="button" class="timeline2-step-label">Paiement<span class="pr-u-mask">, à venir</span></button>
		</li>
		<li class="timeline2-step is-future">
			<button type="button" class="timeline2-step-label">Virement<span class="pr-u-mask">, à venir</span></button>
		</li>
	</ol>${currentBlock}
</div>`,
		};
	},
} as Meta;

export const Basic = { args: { horizontal: false, state: null } };

const step = (label: string, progress: 'past' | 'future') =>
	`<li class="timeline2-step is-${progress}">
			<button type="button" class="timeline2-step-label">${label}<span class="pr-u-mask">, ${progress === 'past' ? 'terminée' : 'à venir'}</span></button>
		</li>`;

export const Collapsable = {
	argTypes: {
		horizontal: { table: { disable: true } },
		state: { table: { disable: true } },
		expanded: {
			control: 'boolean',
			description: 'Adds <code>is-expanded</code> to the fold and shows the folded steps.',
			table: { category: 'story' },
		},
	},
	render: ({ expanded }: { expanded: boolean }) => {
		const folded = expanded ? `\n\t\t${['Contrôle', 'Rapprochement', 'Validation'].map((label) => step(label, 'past')).join('\n\t\t')}` : '';
		return {
			template: `<div class="timeline2">
	<ol class="timeline2-list">
		${step('Réception', 'past')}
		<li class="timeline2-step mod-fold${expanded ? ' is-expanded' : ''}">
			<button type="button" class="timeline2-step-label" aria-expanded="${expanded}">3 étapes terminées</button>
		</li>${folded}
		<li class="timeline2-step is-current" aria-current="step">
			<span class="timeline2-step-label">Confirmation</span>
			<p class="timeline2-step-detail">À réaliser par Marie Bragoulet avant le 18/03/2026</p>
		</li>
		${['Paiement', 'Compensation', 'Réception des fonds'].map((label) => step(label, 'future')).join('\n\t\t')}
	</ol>
</div>`,
		};
	},
	args: { expanded: false },
};
