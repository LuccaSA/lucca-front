import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

// Vertical between XS and S only
@include segmentedControl.responsive('container', $verticalMin: 'XS', $verticalMax: 'S');`;

const outputCode = `@layer responsive {
	@container zone (min-width: 40rem) {                            /* XS ≤ zone < S: vertical */
		@container zone not (min-width: 50rem) {
			.segmentedControl { --components-segmentedControl-direction: column; … }
		}
	}
	@container zone (not (min-width: 40rem)) or (min-width: 50rem) { /* outside: back to the base values */
		.segmentedControl { --components-segmentedControl-direction: row; … }
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-range-story',
	styleUrl: './07-range.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocRangeStory', 'data-poc-zone': 'XS S', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<lu-container>
					<p class="pocLabel">Plage : vertical entre XS (640px) et S (800px)</p>
					<poc-segmented />
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>Avec <code>$verticalMin</code> et <code>$verticalMax</code> renseignés tous les deux, l’état s’applique entre les deux paliers, et nulle part ailleurs.</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1440px</span>, navigation étendue et panneau ouvert (contenu d’environ <span class="pocValue mod-zone">750px</span>, entre XS et S), il
				passe à la verticale. Sur un écran de <span class="pocValue mod-viewport">1300px</span> (contenu d’environ <span class="pocValue mod-zone">610px</span>, sous XS), il repasse à l’horizontale,
				et sur un écran de <span class="pocValue mod-viewport">1024px</span> (contenu d’environ <span class="pocValue mod-zone">340px</span>) aussi : la plage remplace le palier XXS. En réduisant la
				navigation et en fermant le panneau, le contenu dépasse S : il repasse aussi à l’horizontale.
			</p>
			<p>À l’extrême, ne plus varier du tout : <a href="./?path=/story/qa-responsive-poc-régler-les-paliers-8-annuler-le-responsive--story" target="_top">l’étape 8, « Annuler le responsive »</a>.</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Avec <code>$verticalInverted: true</code>, l’état s’applique aux extrémités : sous XS et à partir de S.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						Comme pour un palier, l’état est complet : l’état d’un côté, le retour à la base de l’autre. Dans la plage, deux requêtes imbriquées ; hors de la plage, une seule requête avec
						<code>or</code>.
					</li>
					<li>Le footer accepte aussi une plage pour son état : <code>$narrowMin</code> et <code>$narrowMax</code>.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocRangeStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Régler les paliers/7. Utiliser une plage',
	component: PocRangeStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocRangeStory> = {
	name: '7. Utiliser une plage',
};
