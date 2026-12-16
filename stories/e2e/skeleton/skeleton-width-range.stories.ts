import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { WidthRange } from '@/stories/loaders/skeleton/skeleton-width-range.stories';
import { expect } from 'storybook/test';
import { getLines, measureLine, supportsCssRandom, withSkeletonStyles } from './skeleton-width';

export default {
	...meta,
	title: 'E2E/Skeleton/WidthRange',
	tags: ['!autodocs'],
};

export const WidthRangeTEST = createTestStory(
	WidthRange,
	withSkeletonStyles(async ({ canvasElement, step }) => {
		await waitForAngular();
		const [defaultLine, boundedLine] = getLines(canvasElement).map((line) => measureLine(line).visible);

		await step('A line without bounds stays within the default range', async () => {
			await expect(defaultLine).toBeGreaterThanOrEqual(32.5);
			await expect(defaultLine).toBeLessThanOrEqual(66.5);
		});

		await step('A line with bounds stays within them', async () => {
			await expect(boundedLine).toBeGreaterThanOrEqual(59.5);
			await expect(boundedLine).toBeLessThanOrEqual(100);
		});

		if (!supportsCssRandom) {
			await step('Without CSS random(), each line shows the middle of its range', async () => {
				await expect(defaultLine).toBeCloseTo(49.5, 0);
				await expect(boundedLine).toBeCloseTo(80, 0);
			});
		}
	}),
);
