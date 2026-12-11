import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';

const layoutCode = `<lu-main-layout>
	<lu-main-layout-block>
		<lu-container>
			<lu-segmented-control>…</lu-segmented-control>
		</lu-container>
	</lu-main-layout-block>
</lu-main-layout>`;

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';`;

const mechanismCode = `// segmentedControl/index.scss — loaded by lu-segmented-control, as before
.segmentedControl {
	@layer components {
		@include vars;
		@include component;

		// default width behaviour, now with the base of the component
		@include media.max('XXS') {
			@include vertical;
		}
	}

	@layer mods {
		&.mod-vertical {
			@include vertical;
		}
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-default-story',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { 'data-poc-viewport': 'XXS' },
	template: `
		<poc-shell [contentZone]="false" navClosed panelClosed>
			<lu-main-layout-block>
				<lu-container>
					<poc-segmented />
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>L’application ne change rien. Le segmented control garde son comportement actuel, calé sur la largeur de l’écran (&#64;media) : il passe à la verticale sous XXS (480px).</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Ouvrir la navigation ou le panneau change la largeur du contenu, mais pas le segmented control, qui suit l’écran. Sur un écran de
				<span class="pocValue mod-viewport">1024px</span>, navigation étendue et panneau ouvert, le contenu ne fait plus qu’environ 340px : le segmented control reste horizontal et se tasse, comme sur
				un grand écran.
			</p>
			<p>Pour qu’il suive la largeur du contenu : <a href="./?path=/story/qa-responsive-poc-comprendre-2-basculer-en-container--story" target="_top">l’étape 2, « Basculer en &#64;container »</a>.</p>

			<h2 class="pocDoc-title">Layout</h2>
			<pre class="pocDoc-code">{{ layoutCode }}</pre>
			<p>Inchangé.</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Inchangé.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ mechanismCode }}</pre>
				<ul>
					<li>La règle &#64;media par défaut reste dans <code>index.scss</code>, chargé par lu-segmented-control : rien n’est déplacé, rien n’est chargé en plus.</li>
					<li>Seul changement : elle passe de la couche <code>mods</code> à la couche <code>components</code>, sous les appels de l’application (couche <code>responsive</code>, étapes suivantes).</li>
					<li>
						Le rendu est le même : les autres règles qui posent les mêmes variables (<code>mod-vertical</code>, segmented control dans une barre de filtres) restent dans <code>mods</code>, au-dessus
						des deux. Vérifié en comparant les styles calculés avant et après.
					</li>
				</ul>
			</details>
		</div>
	`,
})
class PocDefaultStory {
	readonly layoutCode = layoutCode;
	readonly sassCode = sassCode;
	readonly mechanismCode = mechanismCode;
}

export default {
	title: 'QA/Responsive POC/Comprendre/1. Sans changement',
	component: PocDefaultStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocDefaultStory> = {
	name: '1. Sans changement',
};
