import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';

const layoutCode = `<lu-main-layout class="myLayout" contentZone sidebarZone>
	<div mainLayoutSidebar>
		<lu-segmented-control>…</lu-segmented-control>
	</div>
	<lu-main-layout-block>
		<lu-container>…</lu-container>
	</lu-main-layout-block>
</lu-main-layout>`;

const cssCode = `// Optional: another width than the default one (20rem), on a wide layout
.myLayout {
	--components-mainLayout-sidebar-inlineSizeWide: 24rem;
}`;

const sassCode = `// styles.scss — same call as in step 2
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

@include segmentedControl.responsive('container');`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-sidebar-zone-story',
	styleUrl: './12-sidebar-zone.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocSidebarZoneStory', 'data-poc-zone': '', 'data-poc-viewport': '' },
	template: `
		<poc-shell sidebarZone navClosed panelClosed>
			<div mainLayoutSidebar class="pocSidebarZoneStory-sidebar">
				<p class="pocLabel">Sidebar de 320px, déclarée comme zone</p>
				<poc-segmented />
			</div>
			<lu-main-layout-block>
				<lu-container>
					<p class="pocLabel">Contenu de lu-main-layout</p>
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				Même besoin qu’à <a href="./?path=/story/qa-responsive-poc-comprendre-4-poser-sa-propre-zone--story" target="_top">l’étape 4, « Poser sa propre zone »</a>, dans la sidebar de lu-main-layout,
				avec l’input <code>sidebarZone</code> (la classe <code>mod-sidebarZone</code> en HTML). Il déclare la sidebar comme zone et lui donne une largeur de 20rem quand le layout est en ligne.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>La sidebar fait <span class="pocValue mod-zone">320px</span>, sous le palier XXS (480px) : son segmented control passe à la verticale, quelle que soit la largeur de l’écran ou du contenu.</p>
			<p>
				Les marges de la page, communes à plusieurs composants :
				<a href="./?path=/story/qa-responsive-poc-cas-particuliers-13-marges-de-page--story" target="_top">l’étape 13, « Marges de page »</a>.
			</p>

			<h2 class="pocDoc-title">Layout</h2>
			<pre class="pocDoc-code">{{ layoutCode }}</pre>
			<pre class="pocDoc-code">{{ cssCode }}</pre>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Rien de propre à ce cas : c’est le même appel qu’à l’étape 2.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<ul>
					<li>
						<code>container-type: inline-size</code> ignore la largeur des enfants. La sidebar a par défaut <code>inline-size: auto</code> : sans largeur explicite, elle s’effondre à 0 dès qu’elle
						devient une zone.
					</li>
					<li>
						Avec <code>sidebarZone</code>, la largeur passe par <code>--components-mainLayout-sidebar-inlineSizeWide</code> (20rem), que le layout n’applique qu’en ligne : en colonne, sur un écran
						étroit, la sidebar garde toute la largeur et prend sa largeur du layout, pas de son contenu.
					</li>
					<li>L’application change la largeur avec cette variable, dans sa couche <code>product</code>.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocSidebarZoneStory {
	readonly layoutCode = layoutCode;
	readonly cssCode = cssCode;
	readonly sassCode = sassCode;
}

export default {
	title: 'QA/Responsive POC/Cas particuliers/12. Zone dans la sidebar',
	component: PocSidebarZoneStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocSidebarZoneStory> = {
	name: '12. Zone dans la sidebar',
};
