import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Texts } from '@/stories/loaders/skeleton/skeleton-texts.stories';
import { expect } from 'storybook/test';
import { getLines, measureLine, supportsCssRandom, withSkeletonStyles } from './skeleton-width';

export default {
	...meta,
	title: 'E2E/Skeleton/Texts',
	tags: ['!autodocs'],
};

export const TextsTEST = createTestStory(
	Texts,
	withSkeletonStyles(async ({ canvasElement, step }) => {
		await waitForAngular();
		const widths = getLines(canvasElement).map((line) => measureLine(line).visible);

		await step('Every line stays within the default range', async () => {
			await expect(widths).toHaveLength(3);
			for (const width of widths) {
				await expect(width).toBeGreaterThanOrEqual(32.5);
				await expect(width).toBeLessThanOrEqual(66.5);
			}
		});

		if (supportsCssRandom) {
			await step('Lines get their own width', async () => {
				await expect(new Set(widths.map(Math.round)).size).toBeGreaterThan(1);
			});
		} else {
			await step('Without CSS random(), lines show the middle of the range', async () => {
				for (const width of widths) {
					await expect(width).toBeCloseTo(49.5, 0);
				}
			});
		}
	}),
);
