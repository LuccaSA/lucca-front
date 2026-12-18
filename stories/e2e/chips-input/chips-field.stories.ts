import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Email, Text } from '@/stories/forms/fields/chips/angular/chips-field.stories';
import { expect, userEvent, within } from 'storybook/test';

export default {
	...meta,
	title: 'E2E/ChipsInput',
	tags: ['!autodocs'],
};

// The value of the field, as displayed by the story under it
const modelValue = (canvasElement: HTMLElement) => JSON.parse(within(canvasElement).getByTestId('pr-ng-model').textContent ?? '[]') as string[];

const deleteButton = (canvasElement: HTMLElement, value: string) => within(canvasElement).getByRole('button', { name: `Supprimer ${value}` });

export const EmailTEST = createTestStory(Email, async ({ canvasElement, step }) => {
	await waitForAngular();
	const canvas = within(canvasElement);
	const input = canvas.getByRole('textbox', { name: 'Destinataires' });

	await step('Renders the initial values as a list of chips', async () => {
		await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
		await expect(modelValue(canvasElement)).toEqual(['marie.dupont@example.com', 'paul.martin@example', 'contact@example.com']);
	});

	await step('Mouse: removes a chip with its delete button', async () => {
		await userEvent.click(deleteButton(canvasElement, 'paul.martin@example, format invalide'));
		await waitForAngular();
		await expect(modelValue(canvasElement)).toEqual(['marie.dupont@example.com', 'contact@example.com']);
		await expect(input).toHaveFocus();
	});

	await step('Keyboard: Enter, comma, semicolon and space validate a chip', async () => {
		await userEvent.keyboard('a@example.com{Enter}b@example.com,c@example.com;d@example.com ');
		await waitForAngular();
		await expect(modelValue(canvasElement)).toEqual(['marie.dupont@example.com', 'contact@example.com', 'a@example.com', 'b@example.com', 'c@example.com', 'd@example.com']);
		await expect(input).toHaveValue('');
	});

	await step('Keyboard: a pasted list on several lines becomes several chips', async () => {
		await userEvent.paste('e@example.com\nf@example.com');
		await waitForAngular();
		await expect(modelValue(canvasElement)).toContain('e@example.com');
		await expect(modelValue(canvasElement)).toContain('f@example.com');
		await expect(input).toHaveValue('');
	});

	await step('Keyboard: a pasted list with display names keeps only the addresses', async () => {
		await userEvent.paste('Dupont, Lea <lea.dupont@example.com>; Martin, Hugo <hugo.martin@example.com>');
		await waitForAngular();
		await expect(modelValue(canvasElement).slice(-2)).toEqual(['lea.dupont@example.com', 'hugo.martin@example.com']);
		await expect(input).toHaveValue('');
	});

	await step('Mouse: the clearer removes every chip but the unkillable one', async () => {
		await userEvent.click(canvas.getByRole('button', { name: 'Vider ce champ' }));
		await waitForAngular();
		await expect(modelValue(canvasElement)).toEqual(['contact@example.com']);
		await expect(input).toHaveFocus();
	});
});

export const TextTEST = createTestStory(Text, async ({ canvasElement, step }) => {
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
