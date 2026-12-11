import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { IconComponent } from '@lucca-front/ng/icon';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';
import { PocShellComponent } from './poc-shell.component';

const openCode = `this.dialog.open({
	content: MyDialogComponent,
	size: 'XS',
	zone: true,
});`;

const htmlCode = `<div class="dialog mod-XS mod-zone">…</div>`;

const sassCode = `// styles.scss — same call as in step 2
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

@include segmentedControl.responsive('container');`;

const outputCode = `/* .dialog */
container-name: var(--components-dialog-containerName); /* none by default */
container-type: var(--components-dialog-containerType); /* normal by default */

/* in @layer mods */
.dialog.mod-zone:not(.mod-fitContent) {
	--components-dialog-containerName: zone;
	--components-dialog-containerType: inline-size;
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-dialog-zone-story',
	styleUrl: './17-dialog-zone.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, PocSegmentedComponent, ButtonComponent, IconComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocDialogZoneStory', 'data-poc-viewport': '' },
	template: `
		<div class="pocDialogZoneStory-app">
			<poc-shell navClosed panelClosed />
			<div class="dialog_backdrop"></div>
			<div class="dialog mod-XS mod-zone" role="dialog" aria-labelledby="pocDialogZoneTitle">
				<div class="dialog-inside">
					<header class="dialog-inside-header">
						<button type="button" luButton="ghost" class="dialog-inside-header-button">
							<lu-icon icon="signClose" alt="Fermer" />
						</button>
						<div class="dialog-inside-header-container">
							<h2 class="dialog-inside-header-container-title" id="pocDialogZoneTitle">Choisir la période</h2>
						</div>
					</header>
					<div class="dialog-inside-content">
						<poc-segmented />
					</div>
				</div>
			</div>
		</div>

		<div class="pocDoc">
			<p>
				Une dialog s’ouvre en overlay, hors de toute zone (<a href="./?path=/story/qa-responsive-poc-cas-particuliers-15-footer-dans-une-dialog--story" target="_top">l’étape 15</a>). Avec l’option
				<code>zone</code> de sa configuration (la classe <code>mod-zone</code> en HTML), elle devient elle-même une zone, et les composants basculés en &#64;container suivent sa largeur.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				La dialog XS fait <span class="pocValue mod-zone">400px</span>, sous le palier XXS (480px) : le segmented control passe à la verticale, alors que l’écran est large. Sans l’option, il resterait
				horizontal.
			</p>

			<h2 class="pocDoc-title">Ouverture</h2>
			<pre class="pocDoc-code">{{ openCode }}</pre>
			<pre class="pocDoc-code">{{ htmlCode }}</pre>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Rien de propre à ce cas : c’est le même appel qu’à l’étape 2.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						Les tailles de dialog ont une largeur explicite, ou celle de l’écran sur mobile, pour un drawer ou une sheet : la dialog peut mesurer sa propre largeur. Seule
						<code>fitContent</code>, dont la largeur vient du contenu, est exclue : elle s’effondrerait.
					</li>
					<li>L’option est à la demande : une container query sans nom écrite par l’application dans une dialog suivrait sinon la dialog.</li>
					<li>Pour un popover, dont la largeur vient aussi du contenu : l’utilitaire <code>pr-u-containerZone</code> sur un élément de largeur fixe, à l’intérieur.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocDialogZoneStory {
	readonly openCode = openCode;
	readonly htmlCode = htmlCode;
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Cas particuliers/17. Zone dans une dialog',
	component: PocDialogZoneStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocDialogZoneStory> = {
	name: '17. Zone dans une dialog',
};
