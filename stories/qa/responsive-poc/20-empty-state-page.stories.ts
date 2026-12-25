import { HttpClientModule } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { EmptyStatePageComponent } from '@lucca-front/ng/empty-state';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { PocMeasuresDirective } from './poc-measures.directive';
import { PocShellComponent } from './poc-shell.component';

const sassCode = `// styles.scss
@use '@lucca-front/scss/src/main';
@use '@lucca-front/scss/src/components/emptyState/exports' as emptyState;

@include emptyState.responsive('container');`;

const outputCode = `@layer responsive {
	/* narrow, below S: the illustration goes above the text, an image is hidden, smaller bubbles */
	@container zone not (min-width: 50rem) {
		.emptyState { --components-emptyState-hasIllustration-container-flexDirection: column; … }
	}
	@container zone (min-width: 50rem) {
		.emptyState { --components-emptyState-hasIllustration-container-flexDirection: row; … }
	}

	/* compact, below XXS: smaller heading, actions on the whole width */
	@container zone not (min-width: 30rem) {
		.emptyState { --components-emptyState-page-heading-font: var(--pr-t-font-heading-2); … }
	}
	@container zone (min-width: 30rem) {
		.emptyState { --components-emptyState-page-heading-font: var(--pr-t-font-heading-1); … }
	}
}`;

// POC — not meant to be merged as is.
@Component({
	selector: 'poc-empty-state-page-story',
	styleUrl: './20-empty-state-page.stories.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [PocShellComponent, EmptyStatePageComponent, ButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [PocMeasuresDirective],
	host: { class: 'pocEmptyStatePageStory', 'data-poc-zone': 'XXS S', 'data-poc-viewport': '' },
	template: `
		<poc-shell>
			<lu-empty-state-page heading="Aucune demande d’absence" description="Les demandes de vos collaborateurs apparaîtront ici.">
				<button luButton type="button">Nouvelle demande</button>
				<button luButton="outlined" type="button">Importer</button>
			</lu-empty-state-page>
		</poc-shell>

		<div class="pocDoc">
			<p>Une page vide occupe tout le contenu de la page : elle suit la place laissée par la navigation et le panneau Ask Lucca.</p>
			<h2 class="pocDoc-title">À observer</h2>
			<p>
				Sous S de contenu, les bulles du fond rétrécissent ; sous XXS, le titre passe en H2 et les boutons prennent toute la largeur. Avec une illustration, elle passe au-dessus du texte sous S, et
				une image (<code>lu-empty-state-page-illustration</code>) est masquée.
			</p>

			<h2 class="pocDoc-title">Sass</h2>
			<pre class="pocDoc-code">{{ sassCode }}</pre>

			<details class="pocDoc-details">
				<summary class="pocDoc-title">Mécanisme</summary>
				<pre class="pocDoc-code">{{ outputCode }}</pre>
				<ul>
					<li>Les états ne posent que des variables, lues par <code>mod-page</code> et par les contextes de l’illustration : l’empty state section n’a aucun palier et ne change pas.</li>
					<li>
						L’illustration passe en colonne et l’image est masquée dans le même état, <code>narrow</code> : masquer l’image ne vise que <code>lu-empty-state-page-illustration</code>, une illustration
						personnalisée reste visible au-dessus du texte.
					</li>
				</ul>
			</details>
		</div>
	`,
})
class PocEmptyStatePageStory {
	readonly sassCode = sassCode;
	readonly outputCode = outputCode;
}

export default {
	title: 'QA/Responsive POC/Exemple/20. Page vide',
	component: PocEmptyStatePageStory,
	tags: ['!autodocs'],
	parameters: { controls: { disable: true } },
	decorators: [moduleMetadata({ imports: [HttpClientModule] })],
} as Meta;

export const Story: StoryObj<PocEmptyStatePageStory> = {
	name: '20. Page vide',
};
