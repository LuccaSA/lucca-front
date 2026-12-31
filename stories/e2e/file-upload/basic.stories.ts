import { signal } from '@angular/core';
import { createTestStory } from '@/helpers/stories';
import { waitForAngular } from '@/helpers/test';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import meta, { Multi, Single } from '@/stories/forms/file-upload/angular/basic.stories';

export default {
	...meta,
	title: 'E2E/FileUpload',
	tags: ['!autodocs'],
};

// The mock upload service answers after 2.5s
const UPLOAD_TIMEOUT = { timeout: 5000 };

const createImage = (name: string) => new File(['x'.repeat(1500)], name, { type: 'image/png' });

const getFileInput = (canvasElement: HTMLElement) => canvasElement.querySelector<HTMLInputElement>('input[type="file"]');

const getEntries = (canvasElement: HTMLElement) => Array.from(canvasElement.querySelectorAll('.fileEntry'));

// The file name is surrounded by non-breaking spaces
const deleteButtonName = (fileName: string) => new RegExp(`Supprimer le fichier\\s«\\s${fileName.replace('.', '\\.')}\\s»`);

const dragAndDropPlay = async (canvasElement: HTMLElement) => {
	const input = getFileInput(canvasElement);
	const fileUpload = input.closest('.fileUpload');
	await fireEvent.dragEnter(input);
	await waitForAngular();
	await expect(fileUpload).toHaveClass('is-droppable');
	await fireEvent.dragLeave(input);
	await waitForAngular();
	await expect(fileUpload).not.toHaveClass('is-droppable');
};

// The vitest browser environment does not load the design tokens: the ones read by the tested states are declared around the story
const COLORS = {
	'--pr-t-elevation-surface-raised': 'rgb(255, 255, 255)',
	'--palettes-neutral-300': 'rgb(190, 203, 228)',
	'--palettes-critical-50': 'rgb(255, 235, 236)',
	'--palettes-critical-400': 'rgb(250, 137, 137)',
	'--palettes-product-50': 'rgb(255, 241, 235)',
	'--palettes-product-600': 'rgb(255, 123, 61)',
};

const invalid = signal(true);

// The Single story does not expose the invalid state of its form field
const Invalid = {
	...Single,
	render: (args) => {
		invalid.set(true);
		const { props, template } = Single.render(args);
		const style = Object.entries(COLORS)
			.map(([token, color]) => `${token}: ${color}`)
			.join('; ');
		return {
			props: { ...props, invalid },
			template: `<div style="${style}">${template.replace('<lu-form-field ', '<lu-form-field [invalid]="invalid()" ')}</div>`,
		};
	},
};

const expectColors = async (canvasElement: HTMLElement, background: keyof typeof COLORS, border: keyof typeof COLORS) => {
	const fileUpload = canvasElement.querySelector('.fileUpload');
	await expect(fileUpload).toHaveStyle({ backgroundColor: COLORS[background], borderTopColor: COLORS[border] });
};

export const MultiTEST = createTestStory(Multi, async ({ canvasElement, step }) => {
	await waitForAngular();

	const canvas = within(canvasElement);

	await step('The file input exposes its contract', async () => {
		const input = getFileInput(canvasElement);
		await expect(input).toHaveAttribute('multiple');
		await expect(input).toHaveAccessibleName('Label');
		// Colons are preceded by non-breaking spaces in French
		await expect(canvas.getByText(/Poids maximum pour un fichier\s:\s5Mo\./)).toBeInTheDocument();
	});

	await step('Dragging a file over the field highlights it', async () => {
		await dragAndDropPlay(canvasElement);
	});

	await step('Picking files adds a loading entry for each of them', async () => {
		// The Multi story does not forward its accept arg, so the input gets the invalid "*" token: browsers
		// ignore it, but user-event would reject every file with it
		await userEvent.setup({ applyAccept: false }).upload(getFileInput(canvasElement), [createImage('first.png'), createImage('second.png')]);
		await waitForAngular();
		const entries = getEntries(canvasElement);
		await expect(entries).toHaveLength(2);
		for (const entry of entries) {
			await expect(entry).toHaveClass('is-loading');
		}
		await expect(canvas.getByText('first.png')).toBeInTheDocument();
		await expect(canvas.getByText('second.png')).toBeInTheDocument();
	});

	await step('The entries switch to success once uploaded', async () => {
		await waitFor(() => expect(getEntries(canvasElement).every((entry) => entry.classList.contains('is-success'))).toBe(true), UPLOAD_TIMEOUT);
		await expect(canvas.getAllByText('Fichier PNG')).toHaveLength(2);
		await expect(canvas.getAllByText('1,5ko')).toHaveLength(2);
	});

	await step('The field stays available to pick more files', async () => {
		await expect(getFileInput(canvasElement)).toBeInTheDocument();
	});

	await step('An entry can be deleted with the keyboard', async () => {
		canvas.getByRole('button', { name: deleteButtonName('first.png') }).focus();
		await userEvent.keyboard('{Enter}');
		await waitForAngular();
		await expect(canvas.queryByText('first.png')).not.toBeInTheDocument();
		await expect(getEntries(canvasElement)).toHaveLength(1);
	});

	await step('An entry can be deleted with the mouse', async () => {
		await userEvent.click(canvas.getByRole('button', { name: deleteButtonName('second.png') }));
		await waitForAngular();
		await expect(getEntries(canvasElement)).toHaveLength(0);
	});
});

export const SingleTEST = createTestStory(Single, async ({ canvasElement, step }) => {
	await waitForAngular();

	const canvas = within(canvasElement);

	await step('The file input exposes its contract', async () => {
		const input = getFileInput(canvasElement);
		await expect(input).not.toHaveAttribute('multiple');
		await expect(input).toHaveAttribute('accept', 'image/*');
		await expect(input).toHaveAccessibleName('Label');
		// Colons are preceded by non-breaking spaces in French
		await expect(canvas.getByText(/Formats acceptés\s:\stous les formats d’images\./)).toBeInTheDocument();
		await expect(canvas.getByText(/Poids maximum\s:\s5Mo\./)).toBeInTheDocument();
	});

	await step('Dragging a file over the field highlights it', async () => {
		await dragAndDropPlay(canvasElement);
	});

	await step('Picking a file replaces the field with its entry', async () => {
		await userEvent.upload(getFileInput(canvasElement), createImage('invoice.png'));
		await waitForAngular();
		await expect(getFileInput(canvasElement)).not.toBeInTheDocument();
		const [entry] = getEntries(canvasElement);
		await expect(entry).toHaveClass('is-loading');
		await expect(entry).toHaveClass('mod-L');
		await expect(canvas.getByText('invoice.png')).toBeInTheDocument();
	});

	await step('The entry switches to success once uploaded', async () => {
		await waitFor(() => expect(getEntries(canvasElement)[0]).toHaveClass('is-success'), UPLOAD_TIMEOUT);
	});

	await step('Deleting the entry gives the field back', async () => {
		canvas.getByRole('button', { name: deleteButtonName('invoice.png') }).focus();
		await userEvent.keyboard('{Enter}');
		await waitForAngular();
		await expect(getEntries(canvasElement)).toHaveLength(0);
		await expect(getFileInput(canvasElement)).toBeInTheDocument();
	});
});

export const InvalidTEST = createTestStory(Invalid, async ({ canvasElement, step }) => {
	await waitForAngular();

	await step('An invalid form field applies the error style to the upload area', async () => {
		await expect(getFileInput(canvasElement)).toHaveAttribute('aria-invalid', 'true');
		await expectColors(canvasElement, '--palettes-critical-50', '--palettes-critical-400');
	});

	await step('The droppable style wins over the error style while dragging a file', async () => {
		await fireEvent.dragEnter(getFileInput(canvasElement));
		await waitForAngular();
		await expectColors(canvasElement, '--palettes-product-50', '--palettes-product-600');
	});

	await step('The error style is back once the file leaves the field', async () => {
		await fireEvent.dragLeave(getFileInput(canvasElement));
		await waitForAngular();
		await expectColors(canvasElement, '--palettes-critical-50', '--palettes-critical-400');
	});

	await step('The neutral style is back once the form field is valid', async () => {
		invalid.set(false);
		await waitFor(() => expect(getFileInput(canvasElement)).toHaveAttribute('aria-invalid', 'false'));
		await expectColors(canvasElement, '--pr-t-elevation-surface-raised', '--palettes-neutral-300');
	});
});
