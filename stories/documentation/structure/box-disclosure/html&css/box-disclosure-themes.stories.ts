import { Meta, StoryObj } from '@storybook/angular-vite';

interface ThemesStory {}

export default {
	title: 'Documentation/Structure/BoxDisclosure/HTML&CSS/Themes',
	argTypes: {},
} as Meta;

function getTemplate(args: ThemesStory): string {
	return `<details class="boxDisclosure">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
<details class="boxDisclosure mod-neutral">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
<details class="boxDisclosure mod-sunken">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
<details class="boxDisclosure mod-fancyLight">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>
<details class="boxDisclosure mod-fancyDark">
	<summary class="boxDisclosure-summary">
		<span class="boxDisclosure-summary-text">
			<span class="boxDisclosure-summary-text-heading">Title</span>
			<span class="boxDisclosure-summary-text-subheading">Subheading</span>
		</span>
		<span class="boxDisclosure-summary-metadata">
			<ul class="listing mod-inline mod-divider">
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
				<li class="listing-item"><div class="listing-item-content">Metadata</div></li>
			</ul>
		</span>
		<span aria-hidden="true" class="boxDisclosure-summary-chevron lucca-icon icon-arrowChevronBottom"></span>
	</summary>
	<div class="boxDisclosure-details">Custom content</div>
</details>`;
}

const Template = (args: ThemesStory) => ({
	props: args,
	template: getTemplate(args),
	styles: [
		`
		:host {
			display: flex;
			flex-direction: column;
			gap: var(--pr-t-spacings-100);
		}`,
	],
});

export const Themes: StoryObj<ThemesStory> = {
	args: {},
	render: Template,
};
