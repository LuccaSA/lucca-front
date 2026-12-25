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

// Vertical above 480px of zone instead of below
@include segmentedControl.responsive('container', $verticalInverted: true);`;

const outputCode = `@layer responsive {
	@container zone (min-width: 30rem) {     /* zone ≥ XXS: vertical */
		.segmentedControl { --components-segmentedControl-direction: column; … }
	}
	@container zone not (min-width: 30rem) { /* zone < XXS: back to the base values */
		.segmentedControl { --components-segmentedControl-direction: row; … }
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-inverted-story',
	styleUrl: './06-inverted.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocInvertedStory', 'data-poc-zone': 'XXS', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<lu-container>
					<p class="pocLabel">Inversé : vertical au-dessus de XXS (480px) au lieu d’en dessous</p>
					<poc-segmented />
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				L’état s’applique au-dessus du palier au lieu d’en dessous : <code>$verticalMax</code> garde sa valeur par défaut (XXS), <code>$verticalInverted</code> la retourne. Sur un segmented control,
				c’est surtout une démonstration.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1440px</span>, navigation étendue et panneau ouvert (contenu d’environ <span class="pocValue mod-zone">750px</span>), il passe à la
				verticale. Sur un écran de moins de 480px, il reste horizontal, alors que le défaut calé sur l’écran le passerait à la verticale.
			</p>
			<p>Un seul palier ne suffit pas : <a href="./?path=/story/qa-responsive-poc-régler-les-paliers-7-utiliser-une-plage--story" target="_top">l’étape 7, « Utiliser une plage »</a>.</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						Les deux côtés s’échangent : vertical au-dessus du palier, retour à la base en dessous. C’est là que le retour à la base sert vraiment : sous 480px, il passe devant le défaut, qui mettrait
						le composant à la verticale.
					</li>
				</ul>
			</details>
		</div>
	`,
})
class PocInvertedStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Régler les paliers/6. Inverser le palier',
	component: PocInvertedStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocInvertedStory> = {
	name: '6. Inverser le palier',
};
