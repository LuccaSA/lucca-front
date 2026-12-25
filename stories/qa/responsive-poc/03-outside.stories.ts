import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';

const layoutCode = `<div class="myLayout">
	<main>…</main>
	<aside class="myLayout-aside">
		<lu-segmented-control>…</lu-segmented-control>
	</aside>
</div>`;

const cssCode = `.myLayout-aside {
	inline-size: 20rem;
}`;

const sassCode = `// styles.scss — same call as in step 2
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

@include segmentedControl.responsive('container');`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-outside-story',
	styleUrl: './03-outside.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocOutsideStory', 'data-poc-viewport': 'XXS' },
	template: `
		<div class="pocOutsideStory-layout">
			<div class="pocOutsideStory-main"><p class="pocLabel">Layout maison, sans lu-main-layout</p></div>
			<div class="pocOutsideStory-aside">
				<p class="pocLabel">Colonne de 320px, sans zone</p>
				<poc-segmented />
			</div>
		</div>

		<div class="pocDoc">
			<p>
				L’application a basculé le segmented control en &#64;container (<a href="./?path=/story/qa-responsive-poc-comprendre-2-basculer-en-container--story" target="_top">étape 2</a>), mais celui-ci
				n’est dans aucune zone : il est dans un layout maison, sans lu-main-layout. Il se comporte de la même façon dans un overlay ou dans une page qui n’utilise pas le layout : sans zone, il suit
				l’écran.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				La colonne fait 320px, sous le palier XXS (480px), mais le segmented control reste horizontal et se tasse. Il suit l’écran, comme avant la bascule. Dans une zone de même largeur, il passerait
				à la verticale.
			</p>
			<p>
				Pour qu’il suive sa colonne, celle-ci doit se déclarer comme zone :
				<a href="./?path=/story/qa-responsive-poc-comprendre-4-poser-sa-propre-zone--story" target="_top">l’étape 4, « Poser sa propre zone »</a>.
			</p>

			<h2 class="pocDoc-title">Layout</h2>
			<pre class="pocDoc-code">{{ layoutCode }}</pre>
			<pre class="pocDoc-code">{{ cssCode }}</pre>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>
				Rien de propre à ce cas : c’est le même appel qu’à <a href="./?path=/story/qa-responsive-poc-comprendre-2-basculer-en-container--story" target="_top">l’étape 2</a>, pour toute l’application.
			</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<ul>
					<li>Les règles de la mixin sont toutes dans des <code>&#64;container zone (…)</code>. Sans ancêtre nommé <code>zone</code>, aucune ne s’applique.</li>
					<li>Il ne reste que le comportement par défaut du composant, en &#64;media : pas de rendu cassé, simplement le comportement d’avant la bascule.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocOutsideStory {
	readonly layoutCode = layoutCode;
	readonly cssCode = cssCode;
	readonly sassCode = sassCode;
}

export default {
	title: 'QA/Responsive POC/Comprendre/3. Hors zone',
	component: PocOutsideStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocOutsideStory> = {
	name: '3. Hors zone',
};
