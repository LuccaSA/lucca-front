import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';

const angularCode = `<lu-segmented-control vertical>…</lu-segmented-control>`;

const htmlCode = `<div class="segmentedControl mod-vertical">…</div>`;

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

@include segmentedControl.responsive('container');`;

const outputCode = `/* the mixin, in @layer responsive */
.segmentedControl { … }
/* the class, in @layer mods: above responsive → wins */
.segmentedControl.mod-vertical { … }`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-forced-story',
	styleUrl: './11-forced.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocForcedStory', 'data-poc-zone': 'XXS', 'data-poc-viewport': '' },
	template: `
		<poc-shell navClosed panelClosed>
			<lu-main-layout-block>
				<lu-container>
					<poc-segmented vertical />
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				L’application suit la zone pour tous les segmented controls, mais l’un d’eux est vertical par choix, avec l’input <code>vertical</code>. La classe qu’il pose l’emporte sur la mixin, quelle que
				soit la largeur de la zone.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>Navigation et panneau fermés, la zone dépasse largement XXS, et il reste vertical.</p>
			<p>
				Un dernier cas de zone, à part : la sidebar de lu-main-layout, qui demande une précaution :
				<a href="./?path=/story/qa-responsive-poc-cas-particuliers-12-zone-dans-la-sidebar--story" target="_top">l’étape 12, « Zone dans la sidebar »</a>.
			</p>

			<h2 class="pocDoc-title">Angular</h2>
			<pre class="pocDoc-code">{{ angularCode }}</pre>

			<h2 class="pocDoc-title">HTML</h2>
			<pre class="pocDoc-code">{{ htmlCode }}</pre>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Rien de propre à ce cas : c’est l’appel de l’étape 2.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						La mixin écrit dans la couche <code>responsive</code> ; <code>mod-vertical</code> est dans <code>mods</code>, au-dessus : l’état forcé par la classe s’applique sur toutes les largeurs.
					</li>
					<li>Les classes et les inputs existants gardent donc leur sens : appeler la mixin ne change rien pour un composant à qui une classe impose déjà son état.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocForcedStory {
	readonly angularCode = angularCode;
	readonly htmlCode = htmlCode;
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Cas particuliers/11. Forcer un état avec une classe',
	component: PocForcedStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocForcedStory> = {
	name: '11. Forcer un état avec une classe',
};
