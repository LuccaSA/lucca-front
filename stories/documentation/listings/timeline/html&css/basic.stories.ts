import { Meta } from '@storybook/angular-vite';

export default {
	title: 'Documentation/Listings/Timeline/HTML&CSS/Basic',
	argTypes: {},
	render: () => {
		return {
			template: `<div class="timeline2">
	<ol class="timeline2-list">
		<li class="timeline2-step is-past">
			<button type="button" class="timeline2-step-label">Réception<span class="pr-u-mask">, terminée</span></button>
		</li>
		<li class="timeline2-step is-past">
			<button type="button" class="timeline2-step-label">Validation<span class="pr-u-mask">, terminée</span></button>
		</li>
		<li class="timeline2-step is-current" aria-current="step">
			<span class="timeline2-step-label">Confirmation</span>
			<p class="timeline2-step-detail">À réaliser par Marie Bragoulet avant le 18/03/2026</p>
			<div class="timeline2-step-description">La banque a refusé le prélèvement : les fonds du compte sont insuffisants.</div>
			<button type="button" class="button mod-outlined mod-S">Relancer le prélèvement</button>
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

export const Basic = {};
