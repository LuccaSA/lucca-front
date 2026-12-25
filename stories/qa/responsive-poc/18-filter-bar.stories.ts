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
	host: { class: 'pocFilterBarStory', 'data-poc-zone': 'XXS XS', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-main-layout-block>
				<lu-container>
					<p class="pocLabel">Segmented control seul</p>
					<lu-segmented-control ariaLabel="Statut" [(ngModel)]="aloneStatus">
						<lu-segmented-control-filter label="Tous" value="all" />
						<lu-segmented-control-filter label="Approuvés" value="approved" />
						<lu-segmented-control-filter label="En attente" value="pending" />
					</lu-segmented-control>
					<p class="pocLabel">Le même, dans une barre de filtres</p>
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
				Un composant posé dans un autre peut avoir un rendu imposé par son parent. Seul, le segmented control passe à la verticale quand sa zone est sous XXS. Dans une barre de filtres, il reste
				horizontal : c’est la barre qui fixe sa largeur et son orientation, même quand l’application appelle la mixin du segmented control.
			</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sur un écran de <span class="pocValue mod-viewport">1024px</span>, navigation étendue et panneau ouvert (contenu d’environ <span class="pocValue mod-zone">340px</span>, sous XXS), le segmented
				control seul passe à la verticale. Celui de la barre de filtres reste horizontal, sur toute la largeur : la barre est en rendu étroit, sous XS. Pour le forcer à la verticale dans la barre, il
				faut le demander (<code>vertical</code>).
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>
			<p>Sans l’appel de la barre de filtres, elle suit l’écran. L’appel du segmented control ne change rien dans la barre : c’est elle qui impose sa largeur et son orientation.</p>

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

	aloneStatus = 'all';
	status = 'all';
	formerEmployees = false;
	startingDate: Date | null = null;
}

export default {
	title: 'QA/Responsive POC/Cas particuliers/18. Composant imbriqué',
	component: PocFilterBarStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
} as Meta;

export const Story: StoryObj<PocFilterBarStory> = {
	name: '18. Composant imbriqué',
};
