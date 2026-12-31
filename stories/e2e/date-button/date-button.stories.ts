import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Basic } from '@/stories/forms/date2/date-button.stories';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

export default {
	...meta,
	title: 'E2E/DateButton',
	tags: ['!autodocs'],
};

export const BasicTEST = createTestStory(Basic, async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const calendarButton = canvas.getByRole('button', { name: /calendrier/ });

	await step('Opens with the keyboard on the selected day, under the text field', async () => {
		calendarButton.focus();
		await userEvent.keyboard('{Enter}');
		await waitFor(() => expect(document.activeElement).toHaveTextContent(/^16/));
		await expect(screen.getByRole('combobox')).toHaveValue('16/09/2024');
	});

	await step('Picks a day with the arrow keys, closes and gives the focus back', async () => {
		await userEvent.keyboard('{ArrowRight}');
		await waitFor(() => expect(document.activeElement).toHaveTextContent(/^17/));
		await userEvent.keyboard('{Enter}');
		await waitFor(() => expect(screen.queryByRole('combobox')).toBeNull());
		await expect(calendarButton).toHaveFocus();
		await expect(canvas.getByText(/Sep 17 2024/)).toBeVisible();
	});

	await step('Goes back to today', async () => {
		await userEvent.click(canvas.getByRole('button', { name: /^Aujourd.hui$/ }));
		await waitForAngular();
		await expect(canvas.getByText(new RegExp(new Date().toDateString()))).toBeVisible();
	});
});
