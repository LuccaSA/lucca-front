import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { FooterComponent } from '@lucca-front/ng/footer';
import { IconComponent } from '@lucca-front/ng/icon';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocShellComponent } from './poc-shell.component';

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/footer/exports' as footer;

// .myApp holds the whole application, overlays included
@include footer.responsive('media', $scope: '.myApp');`;

const outputCode = `/* the call, in @layer responsive */
@media not (min-width: 30em) {
	:where(.myApp) .footer:not([class*=mod-narrow]) { --components-footer-direction: column; … }
}
/* the context of the dialog, in @layer mods: its margins, whatever the width */
.dialog .footer { --components-footer-paddingInline: var(--pr-t-spacings-300); }`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-footer-dialog-story',
	styleUrl: './15-footer-dialog.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, FooterComponent, ButtonComponent, IconComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocFooterDialogStory', 'data-poc-viewport': 'XXS' },
	template: `
		<div class="pocFooterDialogStory-app">
			<poc-shell navClosed panelClosed />
			<div class="dialog_backdrop"></div>
			<div class="dialog" role="dialog" aria-labelledby="pocFooterDialogTitle">
				<div class="dialog-inside">
					<header class="dialog-inside-header">
						<button type="button" luButton="ghost" class="dialog-inside-header-button">
							<lu-icon icon="signClose" alt="Fermer" />
						</button>
						<div class="dialog-inside-header-container">
							<h2 class="dialog-inside-header-container-title" id="pocFooterDialogTitle">Modifier la période</h2>
						</div>
					</header>
					<div class="dialog-inside-content">
						<p>Les absences déjà validées sur cette période ne sont pas modifiées.</p>
						<p>Les collaborateurs concernés reçoivent une notification avec les nouvelles dates.</p>
					</div>
					<lu-footer class="dialog-inside-footer">
						<button type="button" luButton>Valider</button>
						<button type="button" luButton="outlined">Annuler</button>
					</lu-footer>
				</div>
			</div>
		</div>

		<div class="pocDoc">
			<p>
				Une dialog s’ouvre en overlay, au-dessus de tout, hors de toute zone. Un appel en &#64;container ne l’atteint donc pas, sauf si elle est elle-même déclarée comme zone (<a
					href="./?path=/story/qa-responsive-poc-cas-particuliers-17-zone-dans-une-dialog--story"
					target="_top"
					>l’étape 17</a
				>). Elle n’est concernée que par un appel qui la vise : en &#64;media, ou avec une portée assez large pour contenir les overlays, comme une classe sur la racine de l’application. Ses marges
				restent celles de la dialog : la mixin ne les touche pas.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>Sous XXS (480px d’écran), le footer de la dialog passe en colonne. Ses marges restent de 24px à toutes les largeurs.</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						Les marges du footer ne sont pas dans la mixin. Celles de la dialog sont un contexte, dans <code>mods</code> : elles l’emportent sur les marges par défaut, quelle que soit la largeur de
						l’écran.
					</li>
				</ul>
			</details>
		</div>
	`,
})
class PocFooterDialogStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Cas particuliers/15. Footer dans une dialog',
	component: PocFooterDialogStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocFooterDialogStory> = {
	name: '15. Footer dans une dialog',
};
