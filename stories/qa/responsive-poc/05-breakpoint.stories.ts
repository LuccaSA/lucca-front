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

// Vertical below 800px of zone instead of 480px
@include segmentedControl.responsive('container', $verticalMax: 'S');`;

const outputCode = `@layer responsive {
	@container zone not (min-width: 50rem) { /* zone < S: vertical */
		.segmentedControl { --components-segmentedControl-direction: column; … }
	}
	@container zone (min-width: 50rem) {     /* zone ≥ S: back to the base values */
		.segmentedControl { --components-segmentedControl-direction: row; … }
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-breakpoint-story',
	styleUrl: './05-breakpoint.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocBreakpointStory', 'data-poc-zone': 'S', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<lu-container>
					<p class="pocLabel">Palier surchargé : S (800px) au lieu de XXS (480px)</p>
					<poc-segmented />
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				Le layout de l’application laisse moins de place que prévu au segmented control : elle le fait passer à la verticale plus tôt. Elle ne touche pas au composant, seulement au palier de la mixin.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1440px</span>, navigation étendue et panneau ouvert, le contenu fait environ <span class="pocValue mod-zone">750px</span>. Sous S, le
				segmented control passe à la verticale, là où le palier par défaut le laisserait horizontal. En réduisant la navigation et en fermant le panneau, il repasse à l’horizontale.
			</p>
			<p>
				Le palier peut aussi jouer dans l’autre sens : <a href="./?path=/story/qa-responsive-poc-régler-les-paliers-6-inverser-le-palier--story" target="_top">l’étape 6, « Inverser le palier »</a>.
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>L’état et son retour à la base sont générés sur le même palier : changer l’un déplace l’autre, sans trou ni chevauchement.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocBreakpointStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Régler les paliers/5. Surcharger un palier',
	component: PocBreakpointStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocBreakpointStory> = {
	name: '5. Surcharger un palier',
};
