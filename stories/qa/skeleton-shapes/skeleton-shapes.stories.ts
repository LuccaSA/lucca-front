import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LU_RANDOM } from '@lucca/prisme/core';
import { SkeletonTextComponent, SkeletonShapeComponent } from '@lucca-front/ng/skeleton';
import { Meta, StoryObj } from '@storybook/angular-vite';

@Component({
	selector: 'skeleton-stories',
	templateUrl: './skeleton-shapes.stories.html',
	imports: [SkeletonTextComponent, SkeletonShapeComponent],
	// Stable widths for the visual comparison (99%, 99%, 49.5% for three lines)
	providers: [{ provide: LU_RANDOM, useValue: () => 0.5 }],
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
