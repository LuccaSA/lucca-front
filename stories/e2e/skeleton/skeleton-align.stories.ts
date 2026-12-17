import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Align } from '@/stories/loaders/skeleton/skeleton-align.stories';
import { expect } from 'storybook/test';
import { measureLine, withSkeletonStyles } from './skeleton-width';

export default {
	...meta,
	title: 'E2E/Skeleton/Align',
	tags: ['!autodocs'],
};

export const AlignTEST = createTestStory(
	Align,
	withSkeletonStyles(async ({ canvasElement, step }) => {
		await waitForAngular();
		const centered = canvasElement.querySelector<HTMLElement>('.skeleton-item.mod-alignCenter');

		await step('A centered line with a fixed width stays centered', async () => {
			const { visible, start, end } = measureLine(centered);
			await expect(visible).toBeCloseTo(50, 0);
			await expect(start).toBeCloseTo(end, 0);
		});

		await step('A centered line with a random width stays centered', async () => {
			// The documentation shows the alignment with a fixed width: without it, the width is drawn once and used on both sides.
			centered.style.removeProperty('--components-skeleton-text-width');
			const { visible, start, end } = measureLine(centered);
			await expect(visible).toBeGreaterThanOrEqual(32.5);
			await expect(visible).toBeLessThanOrEqual(66.5);
			await expect(start).toBeCloseTo(end, 0);
		});
	}),
);
