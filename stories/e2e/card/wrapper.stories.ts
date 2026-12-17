import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Wrapper } from '@/stories/structure/card2/angular/wrapper.stories';
import { expect, userEvent, within } from 'storybook/test';

export default {
	...meta,
	title: 'E2E/Card/Wrapper',
	tags: ['!autodocs'],
};

const WithAction = { ...Wrapper, args: { ...Wrapper.args, cards: 3, action: true } };

// Variant kept for the tests only: a longer first title, so that the cards of a row have different contents
const Grid = {
	...Wrapper,
	args: { ...Wrapper.args, grid: true, cards: 4 },
	render: (...params: Parameters<NonNullable<typeof meta.render>>) => {
		const story = meta.render!(...params);
		return { ...story, template: story.template.replace('>Title</a>', '>A longer card title that wraps on two lines in a grid column</a>') };
	},
};

const resetFocus = () => (document.activeElement as HTMLElement | null)?.blur();

export const WrapperTEST = createTestStory(WithAction, async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const list = canvas.getByRole('list');
	const button = canvas.getByRole('button', { name: 'Button' });

	await step('Cards are the items of a list, the action stays outside', async () => {
		await expect(within(list).getAllByRole('listitem')).toHaveLength(3);
		await expect(list).not.toContainElement(button);
	});

	await step('Keyboard: the cards come before the action', async () => {
		const links = within(list).getAllByRole('link');
		resetFocus();
		for (const link of links) {
			await userEvent.tab();
			await expect(link).toHaveFocus();
		}
		await userEvent.tab();
		await expect(button).toHaveFocus();
	});
});

export const GridTEST = createTestStory(Grid, async ({ canvasElement, step }) => {
	await waitForAngular();
	// The test viewport is too narrow for several columns
	canvasElement.style.inlineSize = '1000px';

	await step('Cards on the same row have the same height', async () => {
		const cards = [...canvasElement.querySelectorAll('lu-card')].map((card) => card.getBoundingClientRect());
		const firstRow = cards.filter((card) => card.top === cards[0].top);
		await expect(firstRow.length).toBeGreaterThan(1);
		for (const card of firstRow) {
			await expect(card.height).toBe(firstRow[0].height);
		}
	});
});
