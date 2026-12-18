import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';
import { PocStatesDirective } from './poc-states.directive';

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/section/exports' as section;

@include section.responsive('container');`;

const outputCode = `@layer responsive {
	@container zone not (min-width: 40rem) {    /* zone < XS: 16px */
		.section { --components-section-paddingInline: var(--pr-t-spacings-200); }
	}
	@container zone (min-width: 40rem) {        /* XS ≤ zone < S: 32px */
		@container zone not (min-width: 50rem) {
			.section { --components-section-paddingInline: var(--pr-t-spacings-400); }
		}
	}
	@container zone (min-width: 50rem) {        /* zone ≥ S: back to the base values, 48px */
		.section { --components-section-paddingInline: var(--pr-t-spacings-600); }
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-section-bands-story',
	styleUrl: './16-section-bands.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, PocStatesDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocSectionBandsStory', 'data-poc-zone': 'XS S', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<div pocStates>
					<div class="section">
						<p>Les marges horizontales de la section dépendent de la largeur de la zone.</p>
					</div>
				</div>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				Une seule variable, la marge horizontale, avec trois valeurs : 16px sous XS, 32px entre XS et S, et la marge de base (48px) à partir de S. C’est un seul état à trois bandes : deux états
				séparés touchant la même variable s’annuleraient, le retour à la base de l’un effaçant l’autre.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1440px</span>, navigation étendue et panneau ouvert (contenu d’environ <span class="pocValue mod-zone">750px</span>, entre XS et S), les
				marges font 32px. Navigation réduite et panneau fermé, le contenu dépasse S : 48px. Sur un écran de <span class="pocValue mod-viewport">1024px</span>, panneau ouvert (contenu d’environ
				<span class="pocValue mod-zone">340px</span>) : 16px.
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>
				Les deux paliers sont les bornes hautes des bandes : <code>$narrowMax</code> (XS par défaut, 16px) et <code>$compactMax</code> (S par défaut, 32px). Vider l’un supprime sa bande : sans
				<code>$narrowMax</code>, les 32px s’appliquent jusqu’en bas ; sans <code>$compactMax</code>, la marge de base ne revient plus. Pas d’inversion : à trois bandes, elle n’aurait pas de sens
				clair.
			</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>Les trois bandes se suivent sans se chevaucher : chaque requête est un <code>min-width</code> ou sa négation.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocSectionBandsStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Cas particuliers/16. Section : trois bandes',
	component: PocSectionBandsStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocSectionBandsStory> = {
	name: '16. Section : trois bandes',
};
