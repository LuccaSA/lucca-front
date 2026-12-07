import { ChangeDetectionStrategy, Component, LOCALE_ID, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
	ApprobationInboxDetailComponent,
	ApprobationInboxDetailMainBlockComponent,
	ApprobationInboxGroupComponent,
	ApprobationInboxHeaderComponent,
	ApprobationInboxItemComponent,
	ApprobationInboxLinkComponent,
	ApprobationInboxListComponent,
} from '@lucca-front/ng/approbation-inbox';
import { ButtonComponent } from '@lucca-front/ng/button';
import { FilterBarComponent, FilterPillAddonBeforeDirective, FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { CheckboxInputComponent } from '@lucca-front/ng/forms';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { SegmentedControlComponent, SegmentedControlFilterComponent } from '@lucca-front/ng/segmented-control';
import { applicationConfig, Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocShellComponent } from './poc-shell.component';

const layoutCode = `<lu-main-layout responsive="wideM" contentZone>
	<ng-container mainLayoutSidebar>
		<lu-approbation-inbox-list>…</lu-approbation-inbox-list>
	</ng-container>
	<lu-main-layout-block>
		<lu-approbation-inbox-detail>…</lu-approbation-inbox-detail>
	</lu-main-layout-block>
</lu-main-layout>`;

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/filterBar/exports' as filterBar;
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;
@use '@lucca-front/scss/src/components/mainLayout/exports' as mainLayout;
@use '@lucca-front/scss/src/components/approbationInbox/exports' as approbationInbox;

@include filterBar.responsive('container');
@include segmentedControl.responsive('container');

// The page whose sidebar is large switches to a row later
@include mainLayout.responsive('container', $wideMin: 44rem, $scope: '.approbationInboxPage');

// The inbox switches at the same width; the header of the detail follows the content column (contentZone)
@include approbationInbox.responsive('container', $listAloneMax: 44rem, $wideMarginsMin: 44rem, $scope: '.approbationInboxPage');`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-approbation-inbox-story',
	styleUrl: './19-approbation-inbox.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [
		FormsModule,
		PocShellComponent,
		ApprobationInboxListComponent,
		ApprobationInboxGroupComponent,
		ApprobationInboxItemComponent,
		ApprobationInboxLinkComponent,
		ApprobationInboxDetailComponent,
		ApprobationInboxHeaderComponent,
		ApprobationInboxDetailMainBlockComponent,
		ButtonComponent,
		FilterBarComponent,
		FilterPillComponent,
		FilterPillAddonBeforeDirective,
		CheckboxInputComponent,
		MainLayoutBlockComponent,
		SegmentedControlComponent,
		SegmentedControlFilterComponent,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocApprobationInboxStory', 'data-poc-zone': 'M L', 'data-poc-viewport': '' },
	template: `
		<poc-shell responsive="wideM" mainZone>
			<ng-container mainLayoutSidebar>
				<lu-approbation-inbox-list [detailsComponent]="detail">
					<lu-filter-bar approbationInboxListFilterBar>
						<lu-segmented-control *luFilterPillAddonBefore ariaLabel="Demandes" [(ngModel)]="origin">
							<lu-segmented-control-filter label="Par vous" value="you" />
							<lu-segmented-control-filter label="Par d’autres" value="others" />
						</lu-segmented-control>
						<lu-filter-pill label="Inclure les collaborateurs partis" name="includeFormerEmployees">
							<lu-checkbox-input [(ngModel)]="formerEmployees" />
						</lu-filter-pill>
					</lu-filter-bar>
					<lu-approbation-inbox-list-group label="Cette semaine">
						<lu-approbation-inbox-list-item>
							<a href="#" lu-approbation-inbox-list-action approbationInboxListItemTitle current>Congés de Marie Bragoulet</a>
							Du 12 au 16 décembre
						</lu-approbation-inbox-list-item>
						<lu-approbation-inbox-list-item>
							<a href="#" lu-approbation-inbox-list-action approbationInboxListItemTitle>Note de frais de Jean Dupont</a>
							Déplacement à Lyon
						</lu-approbation-inbox-list-item>
					</lu-approbation-inbox-list-group>
				</lu-approbation-inbox-list>
			</ng-container>
			<lu-main-layout-block>
				<lu-approbation-inbox-detail #detail>
					<lu-approbation-inbox-detail-header approbationInboxDetailHeader label="Congés de Marie Bragoulet">
						<ng-container approbationInboxDetailActions>
							<button luButton type="button">Approuver</button>
							<button luButton="outlined" type="button">Refuser</button>
						</ng-container>
					</lu-approbation-inbox-detail-header>
					<lu-approbation-inbox-detail-main-block label="Période">Du lundi 12 au vendredi 16 décembre, 5 jours</lu-approbation-inbox-detail-main-block>
					<lu-approbation-inbox-detail-main-block label="Circuit d’approbation">Manager, puis service RH</lu-approbation-inbox-detail-main-block>
				</lu-approbation-inbox-detail>
			</lu-main-layout-block>
		</poc-shell>

		<div class="pocDoc">
			<p>
				L’approbation inbox est un layout : la liste vit dans la sidebar de lu-main-layout, le détail dans son contenu. Sans zone <code>main</code>, tous ses comportements suivent l’écran, en
				&#64;media : détail masqué sous M (la liste seule, le détail s’ouvre à sa place), largeur de la liste selon S, M et L, pied de liste collant sous M, en-tête du détail qui passe à la ligne sous
				L. Avec le panneau Ask Lucca ouvert en grand, la liste et le détail restaient côte à côte : le détail descendait à 120px, un mot par ligne.
			</p>
			<p>
				Prototype : le parent de lu-main-layout est une zone nommée <code>main</code>, la place laissée à la page entre la navigation et le panneau : dans une application,
				<code>.appLayout-main</code> de lu-app-layout. Le layout et l’approbation inbox suivent cette zone au lieu de l’écran.
			</p>
			<p>
				À observer : sur un écran de 1440px, panneau à 25rem, la page fait 752px : deux colonnes, détail de 448px. À partir de 29rem, la page passe sous 44rem (704px) : la liste est seule, le détail
				masqué, comme sur un écran étroit. Panneau fermé, la page fait 1152px, sous L : la liste prend la largeur du palier M (17rem). Sur un écran de 1000px, navigation repliée, la page fait 912px :
				deux colonnes, alors que l’écran est sous M. Liste seule, un élément s’ouvre dans une dialog : un drawer sur un écran large (ici à la hauteur de l’application simulée), une sheet sur un écran
				étroit.
			</p>

			<h2 class="pocDoc-title">Layout</h2>
			<pre class="pocDoc-code">{{ layoutCode }}</pre>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<ul>
					<li>
						La décision « liste seule ou liste et détail » dépend de la largeur de tout lu-main-layout. Un élément ne peut pas interroger sa propre largeur : la zone est son parent. Le contenu
						(<code>contentZone</code>) et la sidebar (<code>sidebarZone</code>) sont ses enfants, ils ne la mesurent pas.
					</li>
					<li>
						Deux zones proches, deux questions : la zone <code>main</code> décide du nombre de colonnes, lue par son nom par les layouts seulement ; les composants suivent leur zone la plus proche,
						comme ailleurs.
					</li>
					<li>
						Palier : M pour l’écran, qui compte aussi la navigation ; 44rem (704px, hors des paliers communs) pour la zone <code>main</code>, qui mesure la page elle-même : le détail garde au moins
						400px ; à XS (640px), il descendait à 336px. Les paliers différant, les deux côtés sont écrits : une page au-dessus de 44rem peut être sur un écran sous M.
					</li>
					<li>
						Le layout suit la zone <code>main</code> par sa mixin, avec le palier de la page : <code>wideM</code> ne sert plus en &#64;container, l’application règle le palier là où elle appelle la
						mixin. L’approbation inbox aussi, au même palier, écrit deux fois.
					</li>
					<li>
						L’en-tête du détail suit sa colonne (<code>contentZone</code>), pas la page : sa place dépend aussi de la largeur de la liste. Sous S (800px) de colonne, les boutons passent à la ligne
						quand ils ne tiennent plus à côté du titre ; au-dessus, ils restent à côté et le titre se coupe.
					</li>
					<li>
						Ouvrir le détail en dialog suit ce que décide le style : le composant observe si le détail est affiché (un détail masqué mesure 0), sans recalculer de palier. La forme de la dialog suit
						l’écran, puisqu’elle s’ouvre sur l’écran : sheet sous M, drawer au-dessus, et elle change de forme si l’écran franchit M pendant qu’elle est ouverte. Elle se ferme quand le détail
						réapparaît à côté de la liste, une fois les transitions terminées : une navigation ou un panneau qui glisse élargit la zone un instant.
					</li>
				</ul>
			</details>
		</div>
	`,
})
class PocApprobationInboxStory {
	readonly layoutCode = layoutCode;
	readonly sassCode = sassCode;

	origin = 'you';
	formerEmployees = false;
}

export default {
	title: 'QA/Responsive POC/Exemples/19. Approbation inbox',
	component: PocApprobationInboxStory,
	tags: ['!autodocs'],
	decorators: [applicationConfig({ providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }] })],
} as Meta;

export const Story: StoryObj<PocApprobationInboxStory> = {
	name: '19. Approbation inbox',
};
