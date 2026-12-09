import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocSegmentedComponent } from './poc-segmented.component';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';

const pageCode = `// my-page.component.scss — a page component with the default encapsulation of Angular
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

@include segmentedControl.responsive('container', $verticalMax: 'S', $scope: ':host');`;

const outputCode = `/* :host becomes the attribute of the page, ::ng-deep reaches its children */
@layer responsive {
	@container zone not (min-width: 50rem) {
		:where([_nghost-xyz]) .segmentedControl { … } /* (0,1,0) */
	}
	…
}`;

// An encapsulated page, as an application writes it: the call is in its own stylesheet
@Component({
	selector: 'poc-page',
	styleUrl: './10-page.component.scss',
	imports: [PocSegmentedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<poc-segmented />`,
})
class PocPageComponent {}

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-page-story',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, MainLayoutBlockComponent, ContainerComponent, PocPageComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocPageStory', 'data-poc-zone': 'S', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<lu-container>
					<poc-page />
				</lu-container>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				L’application change le comportement des segmented controls d’une page, depuis le style de cette page : un composant Angular avec l’encapsulation par défaut. La portée s’écrit
				<code>$scope: ':host'</code>.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1440px</span>, navigation étendue et panneau ouvert (contenu d’environ <span class="pocValue mod-zone">750px</span>, sous S), il passe à la
				verticale. Le segmented control est dans un composant enfant de la page : il est quand même visé.
			</p>
			<p>
				Quand une classe impose déjà un état au composant :
				<a href="./?path=/story/qa-responsive-poc-cas-particuliers-11-forcer-un-état-avec-une-classe--story" target="_top">l’étape 11, « Forcer un état avec une classe »</a>.
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ pageCode }}</pre>
			<p>
				L’appel vise tous les composants de la page, ceux de ses composants enfants compris, et disparaît avec elle. Dans le fichier global ou un composant sans encapsulation,
				<code>:host</code> n’a pas de sens : on garde une classe, comme à l’étape 9.
			</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						Avec <code>$scope: ':host'</code>, la mixin écrit <code>:where(:host) ::ng-deep .segmentedControl</code>. Angular remplace <code>:host</code> par l’attribut de la page et retire
						<code>::ng-deep</code>, qui l’empêche d’ajouter son attribut au reste du sélecteur : la spécificité reste celle de l’appel global.
					</li>
					<li>
						Sans ce <code>$scope</code>, Angular ajoute son attribut au sélecteur : seuls les composants écrits directement dans le template de la page sont visés, pas ceux des composants enfants.
					</li>
					<li>Les styles d’une page sont injectés après le CSS global : l’appel de la page passe devant l’appel global, sans précaution d’ordre.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocPageStory {
	readonly pageCode = pageCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Cas particuliers/10. Appeler depuis une page',
	component: PocPageStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocPageStory> = {
	name: '10. Appeler depuis une page',
};
