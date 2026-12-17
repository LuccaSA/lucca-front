import { Meta, StoryObj } from '@storybook/angular-vite';

interface SkeletonBlockStory {}

export default {
	title: 'Documentation/Loaders/Skeleton',
} as Meta;

function getTemplate(args: SkeletonBlockStory): string {
	return `<div class="skeleton is-loading">
	<span class="skeleton-item"></span>
	<span class="skeleton-item mod-block"></span>
</div>`;
}

const Template = (args: SkeletonBlockStory) => ({
	props: args,
	template: getTemplate(args),
});

export const Block: StoryObj<SkeletonBlockStory> = {
	args: {},
	render: Template,
};
