import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { FooterComponent } from '@lucca-front/ng/footer';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';
import { PocStatesDirective } from './poc-states.directive';

const angularCode = `<!-- mod-narrowAtMediaMaxM: in column below M, based on the screen -->
<lu-footer narrowAtMediaMax="M">…</lu-footer>`;

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/footer/exports' as footer;

@include footer.responsive('container');`;

const outputCode = `@layer responsive {
	@container zone not (min-width: 30rem) {
		.footer:not([class*=mod-narrow]) { … } /* the footers with a forced class are left out */
	}
	@container zone (min-width: 30rem) {
		.footer:not([class*=mod-narrow]) { … }
	}
	…
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-footer-forced-story',
	styleUrl: './14-footer-forced.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, PocStatesDirective, FooterComponent, ButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocFooterForcedStory', 'data-poc-zone': 'S', 'data-poc-viewport': 'M' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<div pocStates>
					<lu-footer narrowAtMediaMax="M">
						<div footerContent>Contenu</div>
						<button type="button" luButton>Valider</button>
						<button type="button" luButton="outlined">Annuler</button>
					</lu-footer>
				</div>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				Le footer a des classes qui forcent la colonne, gardées pour ne rien casser. <code>narrowAtMediaMax</code> le met en colonne sous un palier, selon l’écran. Avec la mixin, la classe garde son
				comportement en entier, même au-dessus de son palier : la zone n’intervient pas.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1024px</span>, navigation étendue et panneau ouvert, la zone ne fait qu’environ <span class="pocValue mod-zone">340px</span>, sous XXS, et
				le footer reste pourtant en ligne : l’écran n’est pas sous M. Sur un écran de <span class="pocValue mod-viewport">1000px</span>, il passe en colonne.
			</p>
			<p>
				Un contexte qui impose ses propres valeurs, la dialog :
				<a href="./?path=/story/qa-responsive-poc-cas-particuliers-15-footer-dans-une-dialog--story" target="_top">l’étape 15, « Footer dans une dialog »</a>.
			</p>

			<h2 class="pocDoc-title">Angular</h2>
			<pre class="pocDoc-code">{{ angularCode }}</pre>

			<p><code>forceNarrow</code> (la classe <code>mod-narrow</code>), toujours en colonne, est exclu de la même façon.</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Rien de propre à ce cas : c’est l’appel de l’étape 13.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						La mixin exclut de l’état <code>narrow</code> les footers qui portent une classe <code>mod-narrow*</code>, avec <code>:not([class*=mod-narrow])</code>. Sans ce <code>:not</code>,
						<code>mod-narrowAtMediaMaxM</code>, dans <code>mods</code> au-dessus de l’appel, ne gagnerait que sous M, et la zone reprendrait la main au-dessus.
					</li>
					<li>
						Pour la même raison, lu-footer ne pose plus <code>mod-narrowAtMediaMaxXXS</code> par défaut (l’input <code>narrowAtMediaMax</code> vaut <code>null</code>) : ce mod faisait la même chose
						que la règle par défaut, mais il aurait exclu tous les footers Angular de la mixin.
					</li>
				</ul>
			</details>
		</div>
	`,
})
class PocFooterForcedStory {
	readonly angularCode = angularCode;
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Cas particuliers/14. Footer : classes forcées',
	component: PocFooterForcedStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocFooterForcedStory> = {
	name: '14. Footer : classes forcées',
};
