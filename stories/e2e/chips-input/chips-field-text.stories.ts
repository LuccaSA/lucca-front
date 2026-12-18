import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Basic } from '@/stories/forms/fields/chips/text/angular/chips-field-text.stories';
import { expect, userEvent, within } from 'storybook/test';
import { deleteButton, modelValue } from './chips-field-helpers';

export default {
	...meta,
	title: 'E2E/ChipsInput/Text',
	tags: ['!autodocs'],
};

export const BasicTEST = createTestStory(Basic, async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const input = canvas.getByRole('textbox', { name: 'Mots-clés' });

	await step('Keyboard: a comma and a space stay in the text, Enter validates it', async () => {
		input.focus();
		await userEvent.keyboard('Lyon, 3e{Enter}');
		await waitForAngular();
		await expect(modelValue(canvasElement)).toEqual(['Paris, 15e', 'Télétravail', '3,5 jours', 'Lyon, 3e']);
	});

	await step('Keyboard: Left moves the focus from the start of the input to the last chip, then between chips', async () => {
		await userEvent.keyboard('{ArrowLeft}');
		await expect(deleteButton(canvasElement, 'Lyon, 3e')).toHaveFocus();
		await userEvent.keyboard('{ArrowLeft}');
		await expect(deleteButton(canvasElement, '3,5 jours')).toHaveFocus();
	});

	await step('Keyboard: Right moves the focus back to the input after the last chip', async () => {
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		await expect(input).toHaveFocus();
	});

	await step('Keyboard: Backspace removes the focused chip and moves the focus to the previous one', async () => {
		await userEvent.keyboard('{ArrowLeft}{Backspace}');
		await waitForAngular();
		await expect(modelValue(canvasElement)).toEqual(['Paris, 15e', 'Télétravail', '3,5 jours']);
		await expect(deleteButton(canvasElement, '3,5 jours')).toHaveFocus();
	});

	await step('Keyboard: Delete removes the focused chip and moves the focus to the next one, then to the input', async () => {
		await userEvent.keyboard('{ArrowLeft}{Delete}');
		await waitForAngular();
		await expect(modelValue(canvasElement)).toEqual(['Paris, 15e', '3,5 jours']);
		await expect(deleteButton(canvasElement, '3,5 jours')).toHaveFocus();
		await userEvent.keyboard('{Delete}');
		await waitForAngular();
		await expect(modelValue(canvasElement)).toEqual(['Paris, 15e']);
		await expect(input).toHaveFocus();
	});
});
