import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import meta, { Basic } from '@/stories/forms/fields/chips/email/angular/chips-field-email.stories';
import { expect, userEvent, within } from 'storybook/test';
import { deleteButton, modelValue } from './chips-field-helpers';

export default {
	...meta,
	title: 'E2E/ChipsInput/Email',
	tags: ['!autodocs'],
};

export const BasicTEST = createTestStory(Basic, async ({ canvasElement, step }) => {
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

	await step('Keyboard: a pasted address already in the list stays in the input', async () => {
		await userEvent.paste('Dupont, Lea <lea.dupont@example.com>');
		await waitForAngular();
		await expect(modelValue(canvasElement).filter((value) => value === 'lea.dupont@example.com')).toHaveLength(1);
		await expect(input).toHaveValue('lea.dupont@example.com');
		await userEvent.clear(input);
	});

	await step('Mouse: the clearer removes every chip but the unkillable one', async () => {
		await userEvent.click(canvas.getByRole('button', { name: 'Vider ce champ' }));
		await waitForAngular();
		await expect(modelValue(canvasElement)).toEqual(['contact@example.com']);
		await expect(input).toHaveFocus();
	});
});
