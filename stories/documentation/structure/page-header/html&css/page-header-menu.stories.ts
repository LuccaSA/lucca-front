import { Meta, StoryObj } from '@storybook/angular-vite';

interface PageHeaderHorizontalNavigationStory {
	sticky: boolean;
}

export default {
	title: 'Documentation/Structure/PageHeader/HTML&CSS/HorizontalNavigation',
	argTypes: {
		sticky: {
			control: {
				type: 'boolean',
			},
		},
	},
} as Meta;

function getTemplate(args: PageHeaderHorizontalNavigationStory): string {
	const sticky = args.sticky ? `mod-sticky` : '';

	return `<header class="pageHeader mod-withHorizontalNavigation ${sticky}">
	<div class="pageHeader-content">
		<div class="pageHeader-content-title">
			<div class="pageHeader-content-title-label">
				<h1 class="pageHeader-content-title-content">H1. Page title</h1>
			</div>
			<div class="pageHeader-content-title-actions">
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
				<span class="pr-u-mask">voir plus</span>
			</button>
		</div>
	</div>
	<div class="pageHeader-description">
		<p class="pr-u-marginBlockEnd0">
			Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed ac justo scelerisque, blandit nibh quis, imperdiet justo.
			Nullam condimentum nulla et neque ultricies bibendum
			<a target="_blank">Lien<span aria-hidden="true" class="lucca-icon icon-arrowExternal mod-XS pr-u-marginInlineStart50"></span></a>.
		</p>
	</div>
	<div class="horizontalNavigation">
		<ul class="horizontalNavigation-list">
			<li class="horizontalNavigation-list-item">
				<a
					class="horizontalNavigation-list-item-action"
					href="#"
					aria-current="page"
				>
					Page
				</a>
			</li>
			<li class="horizontalNavigation-list-item">
				<a
					class="horizontalNavigation-list-item-action"
					href="#"
				>
					Page
				</a>
			</li>
			<li class="horizontalNavigation-list-item">
				<a
					class="horizontalNavigation-list-item-action"
					href="#"
				>
					Page
				</a>
			</li>
		</ul>
	</div>
</header>`;
}

const Template = (args: PageHeaderHorizontalNavigationStory) => ({
	props: args,
	template: getTemplate(args),
});

export const HorizontalNavigationPageHeader: StoryObj<PageHeaderHorizontalNavigationStory> = {
	args: { sticky: false },
	render: Template,
};
