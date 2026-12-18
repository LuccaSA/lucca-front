import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';

const layoutCode = `<lu-main-layout contentZone>
	<lu-main-layout-block>
		<lu-container>
			<lu-segmented-control>…</lu-segmented-control>
		</lu-container>
	</lu-main-layout-block>
</lu-main-layout>`;

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

@include segmentedControl.responsive('container');`;

const outputCode = `@layer responsive {
	@container zone not (min-width: 30rem) { /* zone < XXS */
		.segmentedControl {
			--components-segmentedControl-direction: column;
			--components-segmentedControl-width: auto;
		}
	}
	@container zone (min-width: 30rem) {     /* zone ≥ XXS */
		.segmentedControl {
			--components-segmentedControl-direction: row;
			--components-segmentedControl-width: fit-content;
		}
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-container-story',
	styleUrl: './02-container.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocContainerStory', 'data-poc-zone': 'XXS', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<lu-container>
					<poc-segmented />
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				Correctif de <a href="./?path=/story/qa-responsive-poc-comprendre-1-sans-changement--story" target="_top">l’étape 1, « Sans changement »</a> : l’application fait passer le segmented control en
				&#64;container : il suit la largeur de sa zone, ici le contenu de lu-main-layout, avec le même palier qu’avant (vertical sous XXS), appliqué à la zone au lieu de l’écran.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1024px</span>, navigation étendue et panneau ouvert (contenu d’environ <span class="pocValue mod-zone">340px</span>), il passe à la
				verticale. Réduire la navigation ou fermer le panneau élargit le contenu, et il repasse à l’horizontale dès que le contenu dépasse 480px.
			</p>
			<p>Et s’il n’est dans aucune zone ? <a href="./?path=/story/qa-responsive-poc-comprendre-3-hors-zone--story" target="_top">L’étape 3, « Hors zone »</a>.</p>

			<h2 class="pocDoc-title">Layout</h2>
			<pre class="pocDoc-code">{{ layoutCode }}</pre>
			<p>L’application déclare le contenu de lu-main-layout comme zone, avec <code>contentZone</code> (la classe <code>mod-contentZone</code> en HTML) : c’est la zone que la mixin interroge.</p>
			<p>
				La zone répond aussi aux container queries sans nom de la page, comme les utilitaires <code>pr-u-displayNoneAtContainer*</code> : celles qui n’ont pas de container plus proche se mettent à
				suivre la largeur du contenu. À vérifier en activant <code>contentZone</code>.
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						Les règles de la mixin sont dans la couche <code>responsive</code>, au-dessus du comportement par défaut (<code>components</code>). <code>mod-vertical</code> et les contextes (segmented
						control dans une barre de filtres) sont dans <code>mods</code>, au-dessus des deux : ils gardent la priorité, quelle que soit leur spécificité.
					</li>
					<li>
						L’état est complet : au-dessus du palier, la mixin remet les valeurs de base du composant, pour que le défaut calé sur l’écran ne passe jamais à travers. Ici, il ne retombe jamais sur le
						défaut (la zone n’est jamais plus large que l’écran), mais il devient utile dès qu’on inverse le palier (<a
							href="./?path=/story/qa-responsive-poc-régler-les-paliers-6-inverser-le-palier--story"
							target="_top"
							>étape 6</a
						>) ou qu’on annule le responsive (<a href="./?path=/story/qa-responsive-poc-régler-les-paliers-8-annuler-le-responsive--story" target="_top">étape 8</a>).
					</li>
				</ul>
			</details>
		</div>
	`,
})
class PocContainerStory {
	readonly layoutCode = layoutCode;
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Comprendre/2. Basculer en @container',
	component: PocContainerStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocContainerStory> = {
	name: '2. Basculer en @container',
};
