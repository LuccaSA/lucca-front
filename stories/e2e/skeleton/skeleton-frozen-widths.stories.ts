import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { FrozenWidths } from '@/stories/loaders/skeleton/skeleton-frozen-widths.stories';
import { expect } from 'storybook/test';
import { getLines, measureLine, withSkeletonStyles } from './skeleton-width';

export default {
	...meta,
	title: 'E2E/Skeleton/FrozenWidths',
	tags: ['!autodocs'],
};

export const FrozenWidthsTEST = createTestStory(
	FrozenWidths,
	withSkeletonStyles(async ({ canvasElement, step }) => {
		await waitForAngular();

		await step('A fixed key on the container gives every line the same width', async () => {
			const widths = getLines(canvasElement).map((line) => measureLine(line).visible);
			await expect(widths).toHaveLength(3);
			for (const width of widths) {
				await expect(width).toBeCloseTo(49.5, 0);
			}
		});
	}),
);
