import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { FooterComponent } from '@lucca-front/ng/footer';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';
import { PocStatesDirective } from './poc-states.directive';

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/footer/exports' as footer;
@use '@lucca-front/scss/src/components/container/exports' as container;

// The column of the footer
@include footer.responsive('container');
// The margins of the page: containers, footer, page header
@include container.responsive('container');`;

const outputCode = `@layer responsive {
	/* footer, narrow: in column below XXS */
	@container zone not (min-width: 30rem) {
		.footer:not([class*=mod-narrow]) { --components-footer-direction: column; … }
	}
	@container zone (min-width: 30rem) {
		.footer:not([class*=mod-narrow]) { --components-footer-direction: row; … }
	}

	/* margins of the page, wide: 32px from S */
	@container zone (min-width: 50rem) {
		:is(.container, .footer, .pageHeader, .horizontalNavigation) { --commons-container-paddingInline: var(--pr-t-spacings-400); … }
	}
	@container zone not (min-width: 50rem) {
		:is(.container, .footer, .pageHeader, .horizontalNavigation) { --commons-container-paddingInline: var(--pr-t-spacings-200); … }
	}

	/* margins of the page, spacedBlocks: vertical margins of the blocks, 24px from XS */
	@container zone (min-width: 40rem) {
		.mainLayout-content-inside-block { --components-mainLayout-content-inside-block-firstLastOfType-marginBlock: var(--pr-t-spacings-300); }
	}
	@container zone not (min-width: 40rem) {
		.mainLayout-content-inside-block { --components-mainLayout-content-inside-block-firstLastOfType-marginBlock: var(--pr-t-spacings-200); }
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-footer-states-story',
	styleUrl: './13-footer-states.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocStatesDirective, FooterComponent, ButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocFooterStatesStory', 'data-poc-zone': 'XXS S', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<lu-container>
					<p class="pocLabel">Contenu de la page, dans un container</p>
				</lu-container>
			</lu-main-layout-block>
			<lu-main-layout-block>
				<div pocStates>
					<lu-footer>
						<div footerContent>Contenu</div>
						<button type="button" luButton>Valider</button>
						<button type="button" luButton="outlined">Annuler</button>
					</lu-footer>
				</div>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				Les marges horizontales de la page, 16px puis 32px à partir de S, sont communes aux containers, au footer, à l’en-tête et à la navigation horizontale : ils lisent tous la même variable,
				<code>--commons-container-paddingInline</code>. Un seul appel, celui du container, la fait suivre la zone : tout reste aligné, quel que soit le palier choisi.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1440px</span>, navigation étendue et panneau ouvert (contenu d’environ <span class="pocValue mod-zone">750px</span>, sous S), le container
				et le footer passent ensemble à 16px. Navigation réduite et panneau fermé, le contenu dépasse S : ils reprennent ensemble 32px. Sur un écran de
				<span class="pocValue mod-viewport">1024px</span>, panneau ouvert (contenu d’environ <span class="pocValue mod-zone">340px</span>), le footer passe en plus en colonne.
			</p>
			<p>
				Le footer a aussi des classes qui forcent la colonne :
				<a href="./?path=/story/qa-responsive-poc-cas-particuliers-14-footer-classes-forcées--story" target="_top">l’étape 14, « Footer : classes forcées »</a>.
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>
				La mixin du container a deux états : <code>wide</code>, les marges horizontales (<code>$wideMin</code>, S par défaut, <code>$wideMax</code>, <code>$wideInverted</code>), et
				<code>spacedBlocks</code>, les marges verticales des blocs de lu-main-layout, 16px puis 24px (<code>$spacedBlocksMin</code>, XS par défaut, <code>$spacedBlocksMax</code>,
				<code>$spacedBlocksInverted</code>). Celle du footer n’a plus que la colonne : <code>$narrowMin</code>, <code>$narrowMax</code> (XXS par défaut), <code>$narrowInverted</code>. Les autres
				paramètres sont ceux du segmented control.
			</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						Par défaut, la variable est posée sur la racine, à partir de S d’écran. Une container query ne peut pas la changer à la racine : l’appel la repose sur chaque composant qui la lit, dans la
						zone.
					</li>
					<li>Les contextes gardent la main : le footer d’une dialog garde ses marges de 24px, <code>mod-S</code> du container ses 16px.</li>
					<li>Sans appel du container, les marges suivent l’écran, même si l’application appelle la mixin du footer.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocFooterStatesStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Cas particuliers/13. Marges de page',
	component: PocFooterStatesStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocFooterStatesStory> = {
	name: '13. Marges de page',
};
