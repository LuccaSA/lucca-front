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

@include segmentedControl.responsive(none);`;

const outputCode = `@layer responsive {
	.segmentedControl {
		--components-segmentedControl-direction: row;
		--components-segmentedControl-width: fit-content;
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-none-story',
	styleUrl: './08-none.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocNoneStory', 'data-poc-viewport': '' },
	template: `
		<poc-shell navClosed panelClosed>
			<lu-main-layout-block>
				<lu-container>
					<poc-segmented />
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>L’application ne veut aucune variation de largeur pour le segmented control, nulle part : il reste horizontal, quelle que soit la largeur de l’écran ou de la zone.</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>Sur un écran de moins de 480px, il reste horizontal, là où le défaut le passerait à la verticale.</p>
			<p>
				Ces réglages valent pour toute l’application ; pour un endroit précis :
				<a href="./?path=/story/qa-responsive-poc-régler-les-paliers-9-combiner-global-et-ciblé--story" target="_top">l’étape 9, « Combiner global et ciblé »</a>.
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Même mixin que pour basculer en &#64;container, avec <code>none</code> en premier paramètre. Le palier est ignoré.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>La mixin ne pose que les valeurs de base, sans condition de largeur : le défaut en &#64;media est neutralisé partout, dans une zone ou non.</li>
					<li><code>mod-vertical</code> et les contextes (barre de filtres) sont dans <code>mods</code>, au-dessus de l’appel : ils gardent la priorité.</li>
					<li>
						Ici, tous les segmented controls de l’application perdent leur comportement de largeur. Pour un seul composant, on ajoute une portée :
						<a href="./?path=/story/qa-responsive-poc-régler-les-paliers-9-combiner-global-et-ciblé--story" target="_top">étape 9</a>.
					</li>
				</ul>
			</details>
		</div>
	`,
})
class PocNoneStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Régler les paliers/8. Annuler le responsive',
	component: PocNoneStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocNoneStory> = {
	name: '8. Annuler le responsive',
};
