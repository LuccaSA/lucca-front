import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';

const layoutCode = `<div class="myLayout">
	<main>…</main>
	<aside class="myLayout-aside pr-u-containerZone">
		<lu-segmented-control>…</lu-segmented-control>
	</aside>
</div>`;

const cssCode = `// A width that doesn’t come from the content
.myLayout-aside {
	inline-size: 20rem;
}`;

const sassCode = `// styles.scss — same call as in step 2
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

@include segmentedControl.responsive('container');`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-custom-zone-story',
	styleUrl: './04-custom-zone.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocCustomZoneStory', 'data-poc-zone': '', 'data-poc-viewport': '' },
	template: `
		<div class="pocCustomZoneStory-layout">
			<div class="pocCustomZoneStory-main"><p class="pocLabel">Layout maison, sans lu-main-layout</p></div>
			<div class="pocCustomZoneStory-aside pr-u-containerZone">
				<p class="pocLabel">Colonne de 320px, déclarée comme zone</p>
				<poc-segmented />
			</div>
		</div>

		<div class="pocDoc">
			<p>
				Le layout maison de <a href="./?path=/story/qa-responsive-poc-comprendre-3-hors-zone--story" target="_top">l’étape 3, « Hors zone »</a>, dont la colonne se déclare cette fois comme zone avec
				l’utilitaire <code>pr-u-containerZone</code> : <code>container-name: zone</code> (le nom qu’interroge la mixin) et <code>container-type: inline-size</code>.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				La colonne fait <span class="pocValue mod-zone">320px</span>, sous le palier XXS (480px) : le segmented control passe à la verticale, alors que l’écran est large. Sans zone, à l’étape 3, il
				restait horizontal.
			</p>
			<p>
				Les zones en place, reste à ajuster le palier à la place réelle :
				<a href="./?path=/story/qa-responsive-poc-régler-les-paliers-5-surcharger-un-palier--story" target="_top">l’étape 5, « Surcharger un palier »</a>.
			</p>

			<h2 class="pocDoc-title">Layout</h2>
			<pre class="pocDoc-code">{{ layoutCode }}</pre>
			<pre class="pocDoc-code">{{ cssCode }}</pre>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Rien de propre à ce cas : la mixin interroge la zone la plus proche qui s’appelle <code>zone</code>, quelle que soit la personne qui l’a déclarée.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<ul>
					<li>Une container query interroge l’ancêtre le plus proche qui porte ce nom : une zone posée dans une zone plus large (le contenu de lu-main-layout) prend le pas sur elle.</li>
					<li>
						Une zone ne doit pas tirer sa largeur de son contenu : <code>container-type: inline-size</code> ignore la largeur des enfants, et une colonne dimensionnée par son contenu s’effondre à 0.
						Ici, la colonne a une largeur fixe.
					</li>
					<li>Pour un autre nom de zone, l’application passe <code>$containerName</code> à la mixin.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocCustomZoneStory {
	readonly layoutCode = layoutCode;
	readonly cssCode = cssCode;
	readonly sassCode = sassCode;
}

export default {
	title: 'QA/Responsive POC/Comprendre/4. Poser sa propre zone',
	component: PocCustomZoneStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocCustomZoneStory> = {
	name: '4. Poser sa propre zone',
};
