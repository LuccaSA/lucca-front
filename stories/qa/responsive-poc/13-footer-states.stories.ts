import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { FooterComponent } from '@lucca-front/ng/footer';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';
import { PocStatesDirective } from './poc-states.directive';

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/footer/exports' as footer;

@include footer.responsive('container');`;

const outputCode = `@layer responsive {
	/* narrow: in column below XXS */
	@container zone not (min-width: 30rem) {
		.footer:not([class*=mod-narrow]) { --components-footer-direction: column; … }
	}
	@container zone (min-width: 30rem) {
		.footer:not([class*=mod-narrow]) { --components-footer-direction: row; … }
	}

	/* wide: wide margins from S */
	@container zone (min-width: 50rem) {
		.footer { --components-footer-paddingInline: var(--pr-t-spacings-400); }
	}
	@container zone not (min-width: 50rem) {
		.footer { --components-footer-paddingInline: var(--pr-t-spacings-200); }
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-footer-states-story',
	styleUrl: './13-footer-states.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, PocStatesDirective, FooterComponent, ButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocFooterStatesStory', 'data-poc-zone': 'XXS S', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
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
				Le même mécanisme sur un composant à deux états : <code>narrow</code> (en colonne, sous XXS) et <code>wide</code> (marges larges, à partir de S). Entre les deux, le footer garde son rendu de
				base.
			</p>
			<p>
				À observer : sur un écran de 1440px, navigation dépliée et panneau ouvert (contenu d’environ 750px), il est en ligne avec des marges de 16px. Navigation repliée et panneau fermé, le contenu
				dépasse S : il prend les marges larges (32px). Sur un écran de 1024px, panneau ouvert (contenu d’environ 340px), il passe en colonne.
			</p>
			<p>
				Le footer a aussi des classes qui forcent la colonne :
				<a href="./?path=/story/qa-responsive-poc-14-footer-classes-forcées--story" target="_top">l’étape 14, « Footer : classes forcées »</a>.
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>
				Chaque état a ses paramètres, préfixés par son nom : <code>$narrowMin</code>, <code>$narrowMax</code> (XXS par défaut), <code>$narrowInverted</code>, et <code>$wideMin</code> (S par défaut),
				<code>$wideMax</code>, <code>$wideInverted</code>. Les autres paramètres sont ceux du segmented control.
			</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>Les deux états sont indépendants : ils touchent des variables différentes, et chacun a ses paliers, son inversion et son retour à la base.</li>
					<li>Avec des paliers qui se croisent, ou une inversion, les deux états peuvent s’appliquer en même temps : en colonne avec des marges larges.</li>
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
	title: 'QA/Responsive POC/13. Footer : deux états',
	component: PocFooterStatesStory,
	tags: ['!autodocs'],
} as Meta;

export const Story: StoryObj<PocFooterStatesStory> = {
	name: '13. Footer : deux états',
};
