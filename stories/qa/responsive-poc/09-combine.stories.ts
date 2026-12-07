import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { FilterBarComponent } from '@lucca-front/ng/filter-pills';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

// All the segmented controls
@include segmentedControl.responsive('container');

// Then the ones inside an area, written after the global call
@include segmentedControl.responsive('container', $verticalMax: 'S', $scope: '.myArea');`;

const outputCode = `/* in @layer responsive */
/* global call */
.segmentedControl { … }                               /* (0,1,0) */
/* targeted call: same specificity, written after → wins */
:where(.myArea) .segmentedControl { … }               /* (0,1,0) */
/* in @layer mods, above: context, untouched */
.filterBar .filterBar-segmentedControl.segmentedControl:not(.mod-vertical) { … }`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-combine-story',
	styleUrl: './09-combine.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocSegmentedComponent, FilterBarComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocCombineStory', 'data-poc-zone': 'XXS S', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<lu-container>
					<p class="pocLabel">Appel global : palier XXS</p>
					<poc-segmented />
					<div class="pocCombineStory-target">
						<p class="pocLabel">Appel ciblé : palier S</p>
						<poc-segmented />
						<p class="pocLabel">Dans une barre de filtres : contexte</p>
						<lu-filter-bar>
							<poc-segmented />
						</lu-filter-bar>
					</div>
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				L’application bascule tous les segmented controls en &#64;container, puis change le palier de ceux d’un endroit précis. Chaque cas d’usage (bascule, palier, annulation) peut viser tous les
				composants ou seulement ceux d’un endroit, et les appels se combinent.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1440px</span>, navigation étendue et panneau ouvert (contenu d’environ <span class="pocValue mod-zone">750px</span>), le premier reste
				horizontal, celui de l’appel ciblé passe à la verticale. Celui de la barre de filtres, dans la même zone, reste horizontal : il ne passe à la verticale que forcé (<code>vertical</code>).
			</p>
			<p>
				Pour cibler une page entière, depuis son propre style :
				<a href="./?path=/story/qa-responsive-poc-cas-particuliers-10-appeler-depuis-une-page--story" target="_top">l’étape 10, « Appeler depuis une page »</a>.
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>
				<code>$scope</code> vise les composants placés dans un élément : une région qui revient sur plusieurs pages, une partie d’une page, ou tout endroit hors d’un composant encapsulé. Les appels
				ciblés s’écrivent après l’appel global. Sans appel global, les composants hors de la portée gardent simplement le comportement par défaut.
			</p>
			<p>Pour figer un seul composant dans son rendu de base : <code>responsive(none, $scope: '.mySegmentedControlWrapper')</code>, avec cette classe sur son parent.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						La portée est passée dans <code>:where()</code> : elle n’ajoute pas de spécificité. Un appel ciblé a la même spécificité que l’appel global : c’est l’ordre d’écriture qui les départage, et
						l’état étant complet, l’appel ciblé l’emporte sur toutes les largeurs.
					</li>
					<li>
						Les contextes (segmented control dans une barre de filtres) sont dans <code>mods</code>, au-dessus de la couche des appels : ils restent plus forts que n’importe quel appel, ciblé ou non,
						quelle que soit sa portée. Ce contexte n’annule que le passage automatique à la verticale : un segmented control forcé (<code>mod-vertical</code>) le reste.
						<a href="./?path=/story/qa-responsive-poc-cas-particuliers-15-footer-dans-une-dialog--story" target="_top">L’étape 15</a> le montre avec un footer dans une dialog.
					</li>
				</ul>
			</details>
		</div>
	`,
})
class PocCombineStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Régler les paliers/9. Combiner global et ciblé',
	component: PocCombineStory,
	tags: ['!autodocs'],
} as Meta;

export const Story: StoryObj<PocCombineStory> = {
	name: '9. Combiner global et ciblé',
};
