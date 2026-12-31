import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Basic, Collapsable } from '@/stories/listings/timeline/angular/basic.stories';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

export default {
	...meta,
	title: 'E2E/Timeline',
	tags: ['!autodocs'],
};

// The texts of the details come from Lokalise, so the tests rely on the labels and descriptions given by the story
export const BasicTEST = createTestStory(Basic, async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const validation = canvas.getByRole('button', { name: /^Validation/ });

	await step('Renders one list item per step, the current one marked', async () => {
		const items = canvas.getAllByRole('listitem');
		await expect(items).toHaveLength(5);
		await expect(items[2]).toHaveAttribute('aria-current', 'step');
		await expect(items[2]).toHaveTextContent('Confirmation');
	});

	await step('Hovering a past step opens its detail in a popover', async () => {
		await userEvent.hover(validation);
		await expect(await screen.findByText('Le dossier a été validé sans réserve.')).toBeVisible();
		await userEvent.unhover(validation);
		await waitFor(() => expect(screen.queryByText('Le dossier a été validé sans réserve.')).toBeNull());
	});

	await step('Focusing a past step opens its detail, Escape closes it', async () => {
		validation.focus();
		await expect(validation).toHaveFocus();
		await expect(await screen.findByText('Le dossier a été validé sans réserve.')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByText('Le dossier a été validé sans réserve.')).toBeNull());
	});
});

export const CollapsableTEST = createTestStory(Collapsable, async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const toggle = canvas.getByRole('button', { name: /^3 / });

	await step('Folds the past steps between the first step and the current one', async () => {
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect(canvas.getByText('Réception')).toBeVisible();
		await expect(canvas.queryByText('Contrôle')).toBeNull();
		await expect(canvas.getAllByRole('listitem')).toHaveLength(6);
	});

	await step('Mouse interaction unfolds and folds the steps', async () => {
		await userEvent.click(toggle);
		await waitForAngular();
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect(canvas.getByText('Contrôle')).toBeVisible();
		await expect(canvas.getAllByRole('listitem')).toHaveLength(9);
		await userEvent.click(toggle);
		await waitForAngular();
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect(canvas.queryByText('Contrôle')).toBeNull();
	});

	await step('Keyboard interaction unfolds and folds the steps, the focus stays on the toggle', async () => {
		toggle.focus();
		await userEvent.keyboard('{Enter}');
		await waitForAngular();
		await expect(toggle).toHaveAttribute('aria-expanded', 'true');
		await expect(toggle).toHaveFocus();
		await userEvent.keyboard(' ');
		await waitForAngular();
		await expect(toggle).toHaveAttribute('aria-expanded', 'false');
		await expect(toggle).toHaveFocus();
	});
});
