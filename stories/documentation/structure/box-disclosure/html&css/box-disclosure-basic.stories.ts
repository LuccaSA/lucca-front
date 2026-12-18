import { Meta, StoryObj } from '@storybook/angular-vite';

interface BasicStory {}

export default {
	title: 'Documentation/Structure/BoxDisclosure/HTML&CSS/Basic',
	argTypes: {},
} as Meta;

function getTemplate(args: BasicStory): string {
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
</details>`;
}

const Template = (args: BasicStory) => ({
	props: args,
	template: getTemplate(args),
});

export const Basic: StoryObj<BasicStory> = {
	args: {},
	render: Template,
};
