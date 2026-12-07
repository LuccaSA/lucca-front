import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DateInputComponent } from '@lucca-front/ng/date2';
import { FilterBarComponent, FilterPillAddonBeforeDirective, FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { CheckboxInputComponent } from '@lucca-front/ng/forms';
import { SegmentedControlComponent, SegmentedControlFilterComponent } from '@lucca-front/ng/segmented-control';
import { Meta, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent } from '@lucca-front/ng/main-layout';
import { PocShellComponent } from './poc-shell.component';

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/filterBar/exports' as filterBar;
@use '@lucca-front/scss/src/components/segmentedControl/exports' as segmentedControl;

@include filterBar.responsive('container');
@include segmentedControl.responsive('container');`;

const outputCode = `/* .filterBar: the narrow state only sets variables of the filter bar */
--components-filterBar-flexWrap: wrap;
--components-filterBar-segmentedControl-width: 100%;
--components-filterBar-divider-inlineSize: 100%;

/* in @layer mods: context, above the calls of the segmented control mixin */
.filterBar .filterBar-segmentedControl.segmentedControl:not(.mod-vertical) {
	--components-segmentedControl-direction: row;
	--components-segmentedControl-width: var(--components-filterBar-segmentedControl-width);
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-filter-bar-story',
	styleUrl: './18-filter-bar.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [
		FormsModule,
		PocShellComponent,
		MainLayoutBlockComponent,
		ContainerComponent,
		FilterBarComponent,
		FilterPillComponent,
		FilterPillAddonBeforeDirective,
		CheckboxInputComponent,
		DateInputComponent,
		SegmentedControlComponent,
		SegmentedControlFilterComponent,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocFilterBarStory', 'data-poc-zone': 'XS', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<lu-container>
					<p class="pocLabel">Barre de filtres dans le contenu</p>
					<lu-filter-bar>
						<lu-segmented-control *luFilterPillAddonBefore ariaLabel="Statut" [(ngModel)]="status">
							<lu-segmented-control-filter label="Tous" value="all" />
							<lu-segmented-control-filter label="Approuvés" value="approved" />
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
		</poc-shell>

		<div class="pocDoc">
			<p>
				La barre de filtres suit la largeur de la zone, comme les autres composants basculés. Son état étroit (retour à la ligne, segmented control et divider en pleine largeur) s’appliquait jusqu’ici
				sous le palier XS de l’écran.
			</p>
			<p>
				À observer : sur un écran de 1440px, navigation dépliée, le contenu fait environ 750px avec le panneau à 25rem : la barre est en rendu large. En agrandissant le panneau à 40rem, le contenu
				passe sous le palier XS (640px) : la barre passe en rendu étroit, alors que l’écran est large. Le segmented control reste horizontal : dans une barre de filtres, il ne passe à la verticale que
				forcé (<code>vertical</code>).
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Les deux appels sont indépendants : sans celui de la barre de filtres, son segmented control reste horizontal, et la barre suit l’écran.</p>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>
						Les états de la barre ne posent que ses propres variables. La largeur du segmented control est appliquée par le contexte, dans <code>mods</code> : un appel du mixin du segmented control,
						dans la couche <code>responsive</code>, ne l’écrase pas.
					</li>
					<li>Sur un écran tactile, la barre défile au lieu de passer à la ligne : ce comportement suit le pointeur, pas la largeur, et reste en &#64;media.</li>
				</ul>
			</details>
		</div>
	`,
})
class PocFilterBarStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;

	status = 'all';
	formerEmployees = false;
	startingDate: Date | null = null;
}

export default {
	title: 'QA/Responsive POC/Exemples/18. Barre de filtres',
	component: PocFilterBarStory,
	tags: ['!autodocs'],
} as Meta;

export const Story: StoryObj<PocFilterBarStory> = {
	name: '18. Barre de filtres',
};
