import { Meta, StoryObj } from '@storybook/angular-vite';

interface PageHeaderLeadingTrainlingStory {
	sticky: boolean;
}

export default {
	title: 'Documentation/Structure/PageHeader/HTML&CSS/LeadingTrailing',
	argTypes: {},
} as Meta;

function getTemplate(args: PageHeaderLeadingTrainlingStory): string {
	return `<header class="pageHeader">
	<div class="pageHeader-content">
		<div class="pageHeader-content-title">
			<div class="pageHeader-content-title-leading">
				leading
			</div>
			<div class="pageHeader-content-title-label">
				<h1 class="pageHeader-content-title-content">Page courante</h1>
			</div>
			<div class="pageHeader-content-title-trailing">
				trailing
			</div>
			<div>
				<button type="button" class="button mod-onlyIcon mod-ghost" luTooltip="Modifier">
					<span aria-hidden="true" class="lucca-icon icon-officePen"></span>
					<span class="pr-u-mask">Modifier</span>
				</button>
				<button type="button" class="button mod-onlyIcon mod-ghost" luTooltip="Copier">
					<span aria-hidden="true" class="lucca-icon icon-fileCopy"></span>
					<span class="pr-u-mask">Copier</span>
				</button>
				<button type="button" class="button mod-onlyIcon mod-ghost" luTooltip="Supprimer">
					<span aria-hidden="true" class="lucca-icon icon-trashDelete"></span>
					<span class="pr-u-mask">Supprimer</span>
				</button>
			</div>
		</div>
		<div class="pageHeader-content-actions">
			<label class="textfield mod-search">
				<input class="textfield-input" type="text" placeholder="ex : Mon précieux">
				<span class="textfield-label pr-u-mask">Rechercher</span>
			</label>
			<button type="button" class="button">Button</button>
			<button type="button" class="button mod-outline">Button</button>
			<button type="button" class="button mod-onlyIcon mod-ghost">
				<span aria-hidden="true" class="lucca-icon icon-menuDots"></span>
				<span class="pr-u-mask">Voir plus</span>
			</button>
		</div>
	</div>
	<div class="pageHeader-description">
		<p class="pr-u-marginBlockEnd0">
			Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed ac justo scelerisque, blandit nibh quis, imperdiet justo.
			Nullam condimentum nulla et neque ultricies bibendum.
		</p>
	</div>
</header>`;
}

const Template = (args: PageHeaderLeadingTrainlingStory) => ({
	props: args,
	template: getTemplate(args),
});

export const PageHeaderLeadingTrainlingStory: StoryObj<PageHeaderLeadingTrainlingStory> = {
	args: {},
	render: Template,
};
