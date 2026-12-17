import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Block } from '@/stories/loaders/skeleton/skeleton-block.stories';
import { expect } from 'storybook/test';
import { getLines, measureLine, withSkeletonStyles } from './skeleton-width';

export default {
	...meta,
	title: 'E2E/Skeleton/Block',
	tags: ['!autodocs'],
};

export const BlockTEST = createTestStory(
	Block,
	withSkeletonStyles(async ({ canvasElement, step }) => {
		await waitForAngular();
		const [defaultLine, blockLine] = getLines(canvasElement).map((line) => measureLine(line).visible);

		await step('A line without modifier stays within the default range', async () => {
			await expect(defaultLine).toBeGreaterThanOrEqual(32.5);
			await expect(defaultLine).toBeLessThanOrEqual(66.5);
		});

		await step('A mod-block line is full width', async () => {
			await expect(blockLine).toBeCloseTo(100, 0);
		});
	}),
);
