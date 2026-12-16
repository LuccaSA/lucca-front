import { Meta, StoryObj } from '@storybook/angular-vite';

interface SkeletonFrozenWidthsStory {}

export default {
	title: 'Documentation/Loaders/Skeleton',
} as Meta;

// The HTML a page writes. The story renders the same variable through a binding: Angular turns the camelCase custom properties of a static `style` attribute to kebab-case.
const html = `<div class="skeleton is-loading" style="--components-skeleton-text-widthRandomKey: fixed 0.5;">
	<span class="skeleton-item"></span>
	<span class="skeleton-item pr-u-bodyS"></span>
	<span class="skeleton-item pr-u-bodyXS"></span>
</div>`;

const Template = (args: SkeletonFrozenWidthsStory) => ({
	props: args,
	template: `<div class="skeleton is-loading" [style.--components-skeleton-text-widthRandomKey]="'fixed 0.5'">
	<span class="skeleton-item"></span>
	<span class="skeleton-item pr-u-bodyS"></span>
	<span class="skeleton-item pr-u-bodyXS"></span>
</div>`,
});

export const FrozenWidths: StoryObj<SkeletonFrozenWidthsStory> = {
	args: {},
	render: Template,
	parameters: { docs: { source: { transform: () => html } } },
};
