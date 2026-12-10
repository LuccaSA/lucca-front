import { expect, test } from '@playwright/test';
import { LuFormFieldControl } from '../src/text-input/form-field-control.ts';
import { LuTextInputHarness } from '../src/text-input/index.ts';
import { LuTextareaInputHarness } from '../src/textarea-input/index.ts';
import { openStory } from './story.ts';
import { FORM_FIELD_STORY, TEXTAREA_INPUT_STORY, TEXT_INPUT_ADDONS_STORY, TEXT_INPUT_MASK_STORY, TEXT_INPUT_NO_MESSAGE_STORY, TEXT_INPUT_PASSWORD_STORY, TEXT_INPUT_STORY } from './stories.ts';

const LABEL = 'Label';

test.describe('LuTextInputHarness', () => {
	test('finds a text input by its label and reads its value', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);

		const input = LuTextInputHarness.byLabel(page, LABEL);

		expect(await input.value()).toBe('Example value');
		expect(await input.hasValue()).toBe(true);
		expect(await input.isDisabled()).toBe(false);
	});

	test('finds a text input by its label inside a locator scope', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);

		const input = LuTextInputHarness.byLabel(page.locator('lu-form-field'), LABEL);

		expect(await input.value()).toBe('Example value');
	});

	test('finds it by a part of its label, whatever the case', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY, { label: 'Courriel' });

		expect(await LuTextInputHarness.byLabel(page, 'courr').value()).toBe('Example value');
		expect(await LuTextInputHarness.byLabel(page, /^Courriel/).value()).toBe('Example value');
	});

	test('finds it by a label that is only there for screen readers', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY, { hiddenLabel: true });

		expect(await LuTextInputHarness.byLabel(page, LABEL).value()).toBe('Example value');
	});

	test('finds a text input by a test id on its host', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);
		// No story arg sets a test id: it is put on the host the way an application template would.
		await page.locator('lu-text-input').evaluate((host) => host.setAttribute('data-testid', 'email'));

		expect(await LuTextInputHarness.byTestId(page, 'email').value()).toBe('Example value');
	});

	test('wraps a text input located by other means', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);

		const input = LuTextInputHarness.from(page.locator('lu-text-input'));

		expect(await input.value()).toBe('Example value');
	});

	test('replaces the value and leaves the field', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);
		const input = LuTextInputHarness.byLabel(page, LABEL);

		await input.setValue('Nouvelle valeur');

		await expect.poll(() => input.value()).toBe('Nouvelle valeur');
		await expect(page.getByTestId('pr-ng-model')).toHaveText('Nouvelle valeur');
		await expect(page.locator('lu-text-input input')).not.toBeFocused();
	});

	test('keeps the spaces of a value as they are', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);
		const input = LuTextInputHarness.byLabel(page, LABEL);

		await input.setValue('  deux espaces ');

		await expect.poll(() => input.value()).toBe('  deux espaces ');
	});

	test('types at the end of the value, wherever the caret was, and stays in the field', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);
		const input = LuTextInputHarness.byLabel(page, LABEL);
		await page.locator('lu-text-input input').evaluate((control: HTMLInputElement) => {
			control.focus();
			control.setSelectionRange(0, 0);
		});

		await input.type(' bis');

		await expect.poll(() => input.value()).toBe('Example value bis');
		await expect(page.locator('lu-text-input input')).toBeFocused();
	});

	test('types through a mask, which formats the value as it goes', async ({ page }) => {
		await openStory(page, TEXT_INPUT_MASK_STORY);
		const input = LuTextInputHarness.byLabel(page, LABEL);
		expect(await input.value()).toBeNull();

		await input.type('FR7630006000011234567890189');

		await expect.poll(() => input.value()).toBe('FR76 3000 6000 0112 3456 7890 189');
	});

	test('reads the inline message the field is described with', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);

		expect(await LuTextInputHarness.byLabel(page, LABEL).description()).toBe('Helper text');
	});

	test('reads an inline message given by the application', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY, { inlineMessage: 'Obligatoire' });

		expect(await LuTextInputHarness.byLabel(page, LABEL).description()).toBe('Obligatoire');
	});

	test('reads no description on a field without one', async ({ page }) => {
		await openStory(page, TEXT_INPUT_NO_MESSAGE_STORY);

		expect(await LuTextInputHarness.byLabel(page, LABEL).description()).toBeNull();
	});

	test('tells whether the field is required', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);
		expect(await LuTextInputHarness.byLabel(page, LABEL).isRequired()).toBe(true);

		await openStory(page, TEXT_INPUT_STORY, { required: false });
		expect(await LuTextInputHarness.byLabel(page, LABEL).isRequired()).toBe(false);

		await openStory(page, TEXT_INPUT_NO_MESSAGE_STORY);
		expect(await LuTextInputHarness.byLabel(page, LABEL).isRequired()).toBe(false);
	});

	test('reports a required field invalid once emptied and left, and valid again once filled', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);
		const input = LuTextInputHarness.byLabel(page, LABEL);
		expect(await input.isInvalid()).toBe(false);

		await input.setValue('');

		await expect.poll(() => input.isInvalid()).toBe(true);
		expect(await input.value()).toBeNull();
		expect(await input.hasValue()).toBe(false);

		await input.type('De retour');
		await input.blur();

		await expect.poll(() => input.isInvalid()).toBe(false);
	});

	test('marks a field touched on blur, even one the test never focused', async ({ page }) => {
		await openStory(page, TEXT_INPUT_MASK_STORY);
		const input = LuTextInputHarness.byLabel(page, LABEL);
		expect(await input.isInvalid()).toBe(false);

		await input.blur();

		await expect.poll(() => input.isInvalid()).toBe(true);
	});

	test('tells whether the field is disabled, and refuses to fill it', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY, { disabled: true });
		const input = LuTextInputHarness.byLabel(page, LABEL);

		await expect.poll(() => input.isDisabled()).toBe(true);
		await expect(input.setValue('Refusé')).rejects.toThrow('disabled');
		await expect(input.type('Refusé')).rejects.toThrow('disabled');
		expect(await input.value()).toBe('Example value');
	});

	test('offers a clear button only when asked for', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY);
		expect(await LuTextInputHarness.byLabel(page, LABEL).canClear()).toBe(false);

		await openStory(page, TEXT_INPUT_STORY, { hasClearer: true });
		expect(await LuTextInputHarness.byLabel(page, LABEL).canClear()).toBe(true);
	});

	test('clears the value through its clear button', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY, { hasClearer: true });
		const input = LuTextInputHarness.byLabel(page, LABEL);

		await input.clear();

		expect(await input.value()).toBeNull();
		expect(await input.canClear()).toBe(false);
		await expect(page.getByTestId('pr-ng-model')).toHaveText('');

		await input.blur();
		await expect.poll(() => input.isInvalid()).toBe(true);
	});

	test('offers no clear button on a disabled field', async ({ page }) => {
		// The input renders `lu-clear` whenever it is clearable and filled, without checking whether its
		// control is disabled, and the button resets the control all the same: a user can empty a
		// disabled field. Component bug, reported; the harness reads what is rendered.
		test.fixme(true, 'lu-text-input renders an enabled clear button on a disabled field, which empties it');
		await openStory(page, TEXT_INPUT_STORY, { hasClearer: true, disabled: true });
		const input = LuTextInputHarness.byLabel(page, LABEL);
		await expect.poll(() => input.isDisabled()).toBe(true);

		expect(await input.canClear()).toBe(false);
	});

	test('reaches and fills a password input, which has no role', async ({ page }) => {
		await openStory(page, TEXT_INPUT_PASSWORD_STORY);
		const password = LuTextInputHarness.byLabel(page, LABEL);
		expect(await password.value()).toBeNull();

		await password.setValue('s3cr3t');

		await expect.poll(() => password.value()).toBe('s3cr3t');
		expect(await password.canTogglePasswordVisibility()).toBe(true);
		expect(await password.isPasswordVisible()).toBe(false);
	});

	test('shows and hides a password, keeping its value', async ({ page }) => {
		await openStory(page, TEXT_INPUT_PASSWORD_STORY);
		const password = LuTextInputHarness.byLabel(page, LABEL);
		await password.setValue('s3cr3t');

		await password.showPassword();
		expect(await password.isPasswordVisible()).toBe(true);
		await password.showPassword();
		expect(await password.isPasswordVisible()).toBe(true);
		expect(await password.value()).toBe('s3cr3t');

		await password.hidePassword();
		expect(await password.isPasswordVisible()).toBe(false);
		await password.hidePassword();
		expect(await password.isPasswordVisible()).toBe(false);
		expect(await password.value()).toBe('s3cr3t');
	});

	test('offers no password toggle on a plain text input', async ({ page }) => {
		await openStory(page, TEXT_INPUT_STORY, { hasClearer: true });
		const input = LuTextInputHarness.byLabel(page, LABEL);

		expect(await input.canTogglePasswordVisibility()).toBe(false);
		expect(await input.isPasswordVisible()).toBe(false);
		await expect(input.showPassword()).rejects.toThrow('password');
	});

	test('reads the prefix and the suffix as they are announced', async ({ page }) => {
		await openStory(page, TEXT_INPUT_ADDONS_STORY);
		const input = LuTextInputHarness.byLabel(page, LABEL);

		expect(await input.value()).toBe('42');
		expect(await input.prefix()).toBe('dollars');
		expect(await input.suffix()).toBe('euros par jour');
	});

	test('reads no prefix nor suffix on a field without them', async ({ page }) => {
		await openStory(page, TEXT_INPUT_NO_MESSAGE_STORY);
		const input = LuTextInputHarness.byLabel(page, LABEL);

		expect(await input.prefix()).toBeNull();
		expect(await input.suffix()).toBeNull();
	});
});

test.describe('LuTextareaInputHarness', () => {
	test('finds a textarea by its label and reads its value', async ({ page }) => {
		await openStory(page, TEXTAREA_INPUT_STORY, { value: 'Bonjour' });

		const textarea = LuTextareaInputHarness.byLabel(page, 'label');

		expect(await textarea.value()).toBe('Bonjour');
		expect(await textarea.hasValue()).toBe(true);
		expect(await textarea.isDisabled()).toBe(false);
		expect(await textarea.description()).toBe('Helper text');
	});

	test('finds a textarea by its label inside a locator scope', async ({ page }) => {
		await openStory(page, TEXTAREA_INPUT_STORY, { value: 'Bonjour' });

		const textarea = LuTextareaInputHarness.byLabel(page.locator('lu-form-field'), 'label');

		expect(await textarea.value()).toBe('Bonjour');
	});

	test('reads an empty textarea', async ({ page }) => {
		await openStory(page, TEXTAREA_INPUT_STORY);
		const textarea = LuTextareaInputHarness.byLabel(page, LABEL);

		expect(await textarea.value()).toBeNull();
		expect(await textarea.hasValue()).toBe(false);
	});

	test('finds a textarea by a test id on its host', async ({ page }) => {
		await openStory(page, TEXTAREA_INPUT_STORY, { value: 'Bonjour' });
		// No story arg sets a test id: it is put on the host the way an application template would.
		await page.locator('lu-textarea-input').evaluate((host) => host.setAttribute('data-testid', 'comment'));

		expect(await LuTextareaInputHarness.byTestId(page, 'comment').value()).toBe('Bonjour');
	});

	test('wraps a textarea located by other means', async ({ page }) => {
		await openStory(page, TEXTAREA_INPUT_STORY, { value: 'Bonjour' });

		expect(await LuTextareaInputHarness.from(page.locator('lu-textarea-input')).value()).toBe('Bonjour');
	});

	test('keeps line breaks, and types at the very end of a value spanning several lines', async ({ page }) => {
		await openStory(page, TEXTAREA_INPUT_STORY);
		const textarea = LuTextareaInputHarness.byLabel(page, LABEL);

		await textarea.setValue('Première ligne\nDeuxième ligne');
		await expect.poll(() => textarea.value()).toBe('Première ligne\nDeuxième ligne');
		// The caret is left at the start of the first line, where `End` alone would type.
		await page.getByRole('textbox').evaluate((control: HTMLTextAreaElement) => {
			control.focus();
			control.setSelectionRange(0, 0);
		});

		await textarea.type(' et la suite\nTroisième');

		await expect.poll(() => textarea.value()).toBe('Première ligne\nDeuxième ligne et la suite\nTroisième');
	});

	test('tells whether the textarea is required, and reports it invalid once emptied', async ({ page }) => {
		await openStory(page, TEXTAREA_INPUT_STORY, { required: false });
		expect(await LuTextareaInputHarness.byLabel(page, LABEL).isRequired()).toBe(false);

		await openStory(page, TEXTAREA_INPUT_STORY, { value: 'Bonjour' });
		const textarea = LuTextareaInputHarness.byLabel(page, LABEL);
		expect(await textarea.isRequired()).toBe(true);

		await textarea.setValue('');

		await expect.poll(() => textarea.isInvalid()).toBe(true);
	});

	test('tells whether the textarea is disabled', async ({ page }) => {
		await openStory(page, TEXTAREA_INPUT_STORY, { disabled: true });

		await expect.poll(() => LuTextareaInputHarness.byLabel(page, LABEL).isDisabled()).toBe(true);
	});
});

test.describe('LuFormFieldControl', () => {
	test('reads the helper text, and the error message once the field is invalid', async ({ page }) => {
		await openStory(page, FORM_FIELD_STORY);
		const control = new LuFormFieldControl(page.getByRole('textbox'));
		expect(await control.description()).toBe('Helper text');
		expect(await control.isInvalid()).toBe(false);
		expect(await control.isRequired()).toBe(true);

		await openStory(page, FORM_FIELD_STORY, { invalid: true });

		await expect.poll(() => control.description()).toBe('Error helper text');
		expect(await control.isInvalid()).toBe(true);
	});

	test('reads every description, the inline message before those given to the form field', async ({ page }) => {
		// `span-tooltip-1` is the label's info button, `Additional info`: the only element of the story
		// with an id, besides the label, the control and the inline message. A story arg can only name
		// an element that is already there.
		await openStory(page, FORM_FIELD_STORY, { extraDescribedBy: 'span-tooltip-1' });
		await expect(page.locator('#span-tooltip-1')).toHaveText('Additional info');
		const control = new LuFormFieldControl(page.getByRole('textbox'));

		await expect.poll(() => control.description()).toBe('Helper text Additional info');
	});

	test('ignores a description id that names nothing on the page', async ({ page }) => {
		await openStory(page, FORM_FIELD_STORY, { extraDescribedBy: 'nowhere' });
		const control = new LuFormFieldControl(page.getByRole('textbox'));

		await expect(page.getByRole('textbox')).toHaveAttribute('aria-describedby', /nowhere/);
		expect(await control.description()).toBe('Helper text');
	});
});
