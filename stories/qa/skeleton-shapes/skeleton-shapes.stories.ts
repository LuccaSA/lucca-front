import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SkeletonTextComponent, SkeletonShapeComponent } from '@lucca-front/ng/skeleton';
import { Meta, StoryObj } from '@storybook/angular-vite';

@Component({
	selector: 'skeleton-stories',
	templateUrl: './skeleton-shapes.stories.html',
	imports: [SkeletonTextComponent, SkeletonShapeComponent],
	// Freezes the CSS random() widths of the skeletons (middle of each range) for the visual comparison
	host: { '[style.--components-skeleton-text-widthRandomKey]': "'fixed 0.5'" },
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SkeletonShapesStory {}

export default {
	title: 'QA/Skeleton Shapes',
	component: SkeletonShapesStory,
} as Meta;

const template = () => ({});

export const Basic: StoryObj<SkeletonShapesStory> = {
	args: {},
	render: template,
};
