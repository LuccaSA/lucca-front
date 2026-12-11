import { ChangeDetectionStrategy, Component, input, signal, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '@lucca-front/ng/button';
import { ContainerComponent } from '@lucca-front/ng/container';
import { DateInputComponent } from '@lucca-front/ng/date2';
import { FilterBarComponent, FilterPillAddonBeforeDirective, FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { FooterComponent } from '@lucca-front/ng/footer';
import { CheckboxInputComponent } from '@lucca-front/ng/forms';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PageHeaderComponent } from '@lucca-front/ng/page-header';
import { SegmentedControlComponent, SegmentedControlFilterComponent } from '@lucca-front/ng/segmented-control';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocShellComponent } from './poc-shell.component';

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-why-story',
	styleUrl: './00-why.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [
		FormsModule,
		ButtonComponent,
		ContainerComponent,
		DateInputComponent,
		FilterBarComponent,
		FilterPillAddonBeforeDirective,
		FilterPillComponent,
		FooterComponent,
		CheckboxInputComponent,
		MainLayoutBlockComponent,
		PageHeaderComponent,
		SegmentedControlComponent,
		SegmentedControlFilterComponent,
		PocShellComponent,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocWhyStory', '[class.pocWhyStory-zone]': 'at() === "container"', 'data-poc-zone': 'XXS XS S', 'data-poc-viewport': 'XXS XS S', 'data-poc-tags-above': 'lu-footer' },
	template: `
		<poc-shell navStartsCollapsed panelClosed>
			<ng-container mainLayoutHeader>
				<lu-page-header label="Demandes d’absence" container>
					<ng-container pageHeaderActions>
						<button type="button" luButton="outlined">Exporter</button>
						<button type="button" luButton>Nouvelle demande</button>
					</ng-container>
				</lu-page-header>
			</ng-container>
			<lu-main-layout-block>
				<lu-container>
					<lu-filter-bar>
						<lu-segmented-control *luFilterPillAddonBefore ariaLabel="Statut" [(ngModel)]="status">
							<lu-segmented-control-filter label="Toutes" value="all" />
							<lu-segmented-control-filter label="Approuvées" value="approved" />
							<lu-segmented-control-filter label="En attente" value="pending" />
						</lu-segmented-control>
						<lu-filter-pill label="Inclure les collaborateurs partis" name="includeFormerEmployees">
							<lu-checkbox-input [(ngModel)]="formerEmployees" />
						</lu-filter-pill>
						<lu-filter-pill label="Date de début" name="startingDate">
							<lu-date-input [(ngModel)]="startingDate" />
						</lu-filter-pill>
					</lu-filter-bar>
				</lu-container>
			</lu-main-layout-block>
			<ng-container mainLayoutFooter>
				<lu-footer>
					<div footerContent>3 demandes sélectionnées</div>
					<button type="button" luButton>Approuver</button>
					<button type="button" luButton="outlined">Refuser</button>
				</lu-footer>
			</ng-container>
		</poc-shell>

		<div class="pocDoc">
			<p>
				Aujourd’hui, un composant regarde la largeur de l’écran (&#64;media). Avec une container query (&#64;container), il regarde la largeur de la zone où il est posé : ici, le contenu de la page.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				La navigation est réduite et le panneau Ask Lucca fermé. Sur un écran de <span class="pocValue mod-viewport">1024px</span>, étendre la navigation et ouvrir le panneau ne laisse qu’environ
				<span class="pocValue mod-zone">340px</span> au contenu. En &#64;media, les composants se tassent comme sur un grand écran : ils suivent l’écran. En &#64;container, chacun s’adapte à la place
				qui reste : les boutons de l’en-tête passent l’un sous l’autre, le segmented control de la barre de filtres prend toute la largeur, le pied de page empile ses boutons sur toute la largeur.
				Réduire la navigation ou fermer le panneau leur rend la place.
			</p>
			<p>
				Pourquoi maintenant : la navigation, les panneaux et Ask Lucca prennent de la place à côté du contenu, la largeur de l’écran ne dit plus la place qui reste. Rien ne change tant qu’une
				application ne le demande pas : elle bascule composant par composant, et peut régler les paliers.
			</p>
			<h2 class="pocDoc-title">Et après ?</h2>
			<p>
				Pour l’instant, rien ne change par défaut : une application choisit de suivre la zone en appelant la mixin. Quand les équipes l’auront adoptée, on fera des réglages les plus courants le
				comportement par défaut, dans une version majeure. Les applications qui veulent garder l’ancien comportement le feront en une ligne de configuration.
			</p>
		</div>
	`,
})
class PocWhyStory {
	/**
	 * What the components follow: the screen (@media, their default behaviour) or their zone (@container)
	 */
	readonly at = input<'media' | 'container'>('media');
	readonly status = signal('all');
	readonly formerEmployees = signal(false);
	readonly startingDate = signal<Date | null>(null);
}

export default {
	title: 'QA/Responsive POC/0. Pourquoi',
	component: PocWhyStory,
	tags: ['!autodocs'],
	parameters: { controls: { include: ['at'] } },
	argTypes: {
		at: {
			description: 'Ce que suivent les composants : l’écran (@media, leur comportement par défaut) ou leur zone (@container)',
			options: ['media', 'container'],
			control: { type: 'inline-radio', labels: { media: '@media', container: '@container' } },
		},
	},
	args: {
		at: 'media',
	},
} as Meta;

export const Story: StoryObj<PocWhyStory> = {
	name: '0. Pourquoi',
};
