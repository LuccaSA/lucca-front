# timeline — Code & Implementation

**Sommaire**

- Angular
  - Basic
- HTML/CSS
  - Basic

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-listings-timeline-angular-basic--docs)

## Angular

### Basic

```js
import { ButtonComponent } from '@lucca-front/ng/button';
import { TimelineComponent, TimelineStepComponent } from '@lucca-front/ng/timeline';
import { LOCALE_ID } from '@angular/core';
```

```html
<lu-timeline current="3">
	<lu-timeline-step label="Réception" automatic [date]="receivedOn" />
	<lu-timeline-step
		label="Validation"
		assignee="Paul Martin"
		[date]="pastDate"
		description="Le dossier a été validé sans réserve."
	/>
	<lu-timeline-step
		label="Confirmation"
		assignee="Marie Bragoulet"
		[date]="date"
		description="La banque a refusé le prélèvement : les fonds du compte sont insuffisants."
	>
		<button type="button" luButton size="S">Relancer le prélèvement</button>
	</lu-timeline-step>
	<lu-timeline-step label="Paiement" assignee="Marie Bragoulet" />
	<lu-timeline-step label="Virement" />
</lu-timeline>
```

```html
<lu-timeline current="5" collapsable>
	<lu-timeline-step label="Réception" automatic [date]="receivedOn" />
	<lu-timeline-step label="Contrôle" automatic [date]="receivedOn" />
	<lu-timeline-step label="Rapprochement" assignee="Paul Martin" [date]="pastDate" />
	<lu-timeline-step
		label="Validation"
		assignee="Paul Martin"
		[date]="pastDate"
		description="Le dossier a été validé sans réserve."
	/>
	<lu-timeline-step label="Confirmation" assignee="Marie Bragoulet" [date]="date" />
	<lu-timeline-step label="Paiement" assignee="Marie Bragoulet" />
	<lu-timeline-step label="Compensation" />
	<lu-timeline-step label="Réception des fonds" />
</lu-timeline>
```

## HTML/CSS

### Basic

```css
@forward '@lucca-front/scss/src/components/timeline';
@forward '@lucca-front/scss/src/components/button';
@forward '@lucca-front/scss/src/components/timeline2';
```

```html
<div class="timeline2">
	<ol class="timeline2-list">
		<li class="timeline2-step is-past">
			<button type="button" class="timeline2-step-label">
				Réception
				<span class="pr-u-mask">, terminée</span>
			</button>
		</li>
		<li class="timeline2-step is-past">
			<button type="button" class="timeline2-step-label">
				Validation
				<span class="pr-u-mask">, terminée</span>
			</button>
		</li>
		<li class="timeline2-step is-current" aria-current="step">
			<span class="timeline2-step-label">Confirmation</span>
			<p class="timeline2-step-detail">À réaliser par Marie Bragoulet avant le 18/03/2026</p>
			<div class="timeline2-step-description">
				La banque a refusé le prélèvement : les fonds du compte sont insuffisants.
			</div>
			<button type="button" class="button mod-S">Relancer le prélèvement</button>
		</li>
		<li class="timeline2-step is-future">
			<button type="button" class="timeline2-step-label">
				Paiement
				<span class="pr-u-mask">, à venir</span>
			</button>
		</li>
		<li class="timeline2-step is-future">
			<button type="button" class="timeline2-step-label">
				Virement
				<span class="pr-u-mask">, à venir</span>
			</button>
		</li>
	</ol>
</div>
```

```html
<div class="timeline2">
	<ol class="timeline2-list">
		<li class="timeline2-step is-past">
			<button type="button" class="timeline2-step-label">
				Réception
				<span class="pr-u-mask">, terminée</span>
			</button>
		</li>
		<li class="timeline2-step mod-fold">
			<button type="button" class="timeline2-step-label" aria-expanded="false">3 étapes terminées</button>
		</li>
		<li class="timeline2-step is-current" aria-current="step">
			<span class="timeline2-step-label">Confirmation</span>
			<p class="timeline2-step-detail">À réaliser par Marie Bragoulet avant le 18/03/2026</p>
		</li>
		<li class="timeline2-step is-future">
			<button type="button" class="timeline2-step-label">
				Paiement
				<span class="pr-u-mask">, à venir</span>
			</button>
		</li>
		<li class="timeline2-step is-future">
			<button type="button" class="timeline2-step-label">
				Compensation
				<span class="pr-u-mask">, à venir</span>
			</button>
		</li>
		<li class="timeline2-step is-future">
			<button type="button" class="timeline2-step-label">
				Réception des fonds
				<span class="pr-u-mask">, à venir</span>
			</button>
		</li>
	</ol>
</div>
```
