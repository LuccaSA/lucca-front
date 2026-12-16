import { Meta, StoryObj } from '@storybook/angular-vite';

interface SkeletonWidthRangeStory {}

export default {
	title: 'Documentation/Loaders/Skeleton',
} as Meta;

// The HTML a page writes. The story renders the same bounds through bindings: Angular turns the camelCase custom properties of a static `style` attribute to kebab-case.
const html = `<div class="skeleton is-loading">
	<span class="skeleton-item"></span>
	<span class="skeleton-item" style="--components-skeleton-text-widthMin: 60%; --components-skeleton-text-widthMax: 100%;"></span>
</div>`;

const Template = (args: SkeletonWidthRangeStory) => ({
	props: args,
	template: `<div class="skeleton is-loading">
	<span class="skeleton-item"></span>
	<span class="skeleton-item" [style.--components-skeleton-text-widthMin]="'60%'" [style.--components-skeleton-text-widthMax]="'100%'"></span>
</div>`,
});

export const WidthRange: StoryObj<SkeletonWidthRangeStory> = {
	args: {},
	render: Template,
	parameters: { docs: { source: { transform: () => html } } },
};
