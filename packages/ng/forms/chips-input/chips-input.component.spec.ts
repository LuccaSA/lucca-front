import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, FormField, minLength, required } from '@angular/forms/signals';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ChipsInputComponent } from './chips-input.component';
import { ChipsInputType } from './chips-input.type';
import { FormFieldComponent } from '@lucca-front/ng/form-field';

@Component({
	selector: 'lu-chips-input-field-host',
	imports: [ReactiveFormsModule, ChipsInputComponent, FormFieldComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<lu-form-field label="Recipients"><lu-chips-input [formControl]="control" /></lu-form-field>`,
})
class ChipsInputFieldHostComponent {
	readonly control = new FormControl<string[]>(['a']);
}

@Component({
	selector: 'lu-chips-input-host',
	imports: [ReactiveFormsModule, ChipsInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<lu-chips-input hasClearer [type]="type" [formControl]="control" [unkillableValues]="unkillableValues" [isChipValid]="isChipValid" />`,
})
class ChipsInputHostComponent {
	readonly control = new FormControl<string[]>([]);
	type: ChipsInputType = 'text';
	unkillableValues: string[] = [];
	isChipValid: ((value: string) => boolean) | null = null;
}

describe(ChipsInputComponent.name, () => {
	let fixture: ComponentFixture<ChipsInputHostComponent>;
	let control: FormControl<string[] | null>;
	let host: HTMLElement;
	let inputElement: HTMLInputElement;

	const setup = (configure?: (host: ChipsInputHostComponent) => void) => {
		TestBed.configureTestingModule({ imports: [ChipsInputHostComponent] });
		fixture = TestBed.createComponent(ChipsInputHostComponent);
		configure?.(fixture.componentInstance);
		fixture.detectChanges();
		control = fixture.componentInstance.control;
		host = fixture.nativeElement as HTMLElement;
		inputElement = host.querySelector('input')!;
	};

	const type = (text: string) => {
		inputElement.value = text;
		inputElement.dispatchEvent(new Event('input'));
		fixture.detectChanges();
	};

	const press = (key: string, init: KeyboardEventInit = {}) => {
		const event = new KeyboardEvent('keydown', { key, cancelable: true, ...init });
		inputElement.dispatchEvent(event);
		fixture.detectChanges();
		return event;
	};

	const chips = () => Array.from(host.querySelectorAll<HTMLElement>('.chipsField-chip'));

	const killButtons = () => Array.from(host.querySelectorAll<HTMLButtonElement>('.chip-kill'));

	const pressOnChip = (index: number, key: string, init: KeyboardEventInit = {}) => {
		const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
		killButtons()[index].dispatchEvent(event);
		fixture.detectChanges();
		return event;
	};

	const setCaret = (position: number) => {
		inputElement.focus();
		inputElement.setSelectionRange(position, position);
	};

	it.each([
		['text', 'Enter'],
		['email', 'Enter'],
		['email', ','],
		['email', ';'],
		['email', ' '],
	] as const)('should add the typed value as a chip in a %s field on "%s"', (fieldType, key) => {
		// Arrange
		setup((h) => (h.type = fieldType));
		type('marie@example.com');
		// Act
		const event = press(key);
		// Assert
		expect(control.value).toEqual(['marie@example.com']);
		expect(inputElement.value).toBe('');
		expect(event.defaultPrevented).toBe(true);
		expect(chips().map((chip) => chip.querySelector('.chip-content')?.textContent?.trim())).toEqual(['marie@example.com']);
	});

	it.each([',', ';', ' '])('should type "%s" in the text of a text field', (key) => {
		// Arrange
		setup();
		type('3');
		// Act
		const event = press(key);
		// Assert
		expect(event.defaultPrevented).toBe(false);
		expect(control.value).toEqual([]);
	});

	it('should let Tab move the focus, even with typed text', () => {
		// Arrange
		setup();
		type('marie@example.com');
		// Act
		const event = press('Tab');
		// Assert
		expect(event.defaultPrevented).toBe(false);
	});

	it('should add the typed value as a chip when the focus leaves the field', () => {
		// Arrange
		setup();
		type(' marie@example.com ');
		// Act
		inputElement.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
		fixture.detectChanges();
		// Assert
		expect(control.value).toEqual(['marie@example.com']);
		expect(inputElement.value).toBe('');
	});

	it('should add the typed value as a chip when Tab moves the focus to the clear button', () => {
		// Arrange
		setup();
		control.setValue(['a']);
		fixture.detectChanges();
		type('b');
		// Act
		inputElement.dispatchEvent(new FocusEvent('blur', { relatedTarget: host.querySelector('.chipsField-clear') }));
		fixture.detectChanges();
		// Assert
		expect(control.value).toEqual(['a', 'b']);
	});

	it('should keep the typed text when the focus moves to a chip', () => {
		// Arrange
		setup();
		control.setValue(['a']);
		fixture.detectChanges();
		type('marie@example.com');
		// Act
		inputElement.dispatchEvent(new FocusEvent('blur', { relatedTarget: killButtons()[0] }));
		inputElement.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: killButtons()[0] }));
		fixture.detectChanges();
		// Assert
		expect(control.value).toEqual(['a']);
		expect(inputElement.value).toBe('marie@example.com');
	});

	it('should list the chips before the input, so that the focus order follows the visual order', () => {
		// Arrange
		setup();
		// Act
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		// Assert
		const list = host.querySelector('ul.chipsField-list')!;
		expect(list.querySelectorAll(':scope > li .chipsField-chip')).toHaveLength(2);
		expect(inputElement.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
	});

	it('should not render an empty list', () => {
		// Arrange
		setup();
		// Act
		fixture.detectChanges();
		// Assert
		expect(host.querySelector('.chipsField-list')).toBeNull();
	});

	it('should not add a value twice from a pasted list', () => {
		// Arrange
		setup();
		control.setValue(['a']);
		fixture.detectChanges();
		// Act
		paste('a\nb\nb');
		// Assert
		expect(control.value).toEqual(['a', 'b']);
	});

	it('should turn every entry of a dropped list into a chip in an email field, the last one included', () => {
		// Arrange
		setup((h) => (h.type = 'email'));
		// Act
		type('a, b,; c');
		// Assert
		expect(control.value).toEqual(['a', 'b', 'c']);
		expect(inputElement.value).toBe('');
	});

	const paste = (text: string) => {
		const event = new Event('paste', { cancelable: true });
		Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } });
		inputElement.dispatchEvent(event);
		fixture.detectChanges();
		return event;
	};

	it('should turn every line of a pasted text into a chip', () => {
		// Arrange
		setup();
		// Act
		const event = paste('test1\r\ntest2\ntest3\n');
		// Assert
		expect(event.defaultPrevented).toBe(true);
		expect(control.value).toEqual(['test1', 'test2', 'test3']);
		expect(inputElement.value).toBe('');
	});

	it('should split a pasted list on commas, semicolons and spaces in an email field', () => {
		// Arrange
		setup((h) => (h.type = 'email'));
		// Act
		paste('a@example.com, b@example.com;c@example.com d@example.com');
		// Assert
		expect(control.value).toEqual(['a@example.com', 'b@example.com', 'c@example.com', 'd@example.com']);
	});

	it('should keep only the addresses of a pasted list with display names in an email field', () => {
		// Arrange
		setup((h) => (h.type = 'email'));
		// Act
		paste('Dupont, Marie <marie.dupont@example.com>; Martin, Paul <paul.martin@example.com>');
		// Assert
		expect(control.value).toEqual(['marie.dupont@example.com', 'paul.martin@example.com']);
	});

	it('should keep the bare addresses and drop the quoted display names of a pasted list in an email field', () => {
		// Arrange
		setup((h) => (h.type = 'email'));
		// Act
		paste('"Dupont, Marie" <marie.dupont@example.com>, lea@example.com; "lea@example.com" <lea@example.com>');
		// Assert
		expect(control.value).toEqual(['marie.dupont@example.com', 'lea@example.com']);
	});

	it('should keep a pasted address with a display name even without separator in an email field', () => {
		// Arrange
		setup((h) => (h.type = 'email'));
		// Act
		const event = paste('<marie.dupont@example>');
		// Assert
		expect(event.defaultPrevented).toBe(true);
		expect(control.value).toEqual(['marie.dupont@example']);
	});

	it('should keep the angle brackets of a pasted text in a text field', () => {
		// Arrange
		setup();
		// Act
		paste('Dupont, Marie <marie.dupont@example.com>\nLyon');
		// Assert
		expect(control.value).toEqual(['Dupont, Marie <marie.dupont@example.com>', 'Lyon']);
	});

	it('should split a pasted row of a spreadsheet on tabs in a text field', () => {
		// Arrange
		setup();
		// Act
		paste('Paris, 15e\tLyon\t3,5 jours');
		// Assert
		expect(control.value).toEqual(['Paris, 15e', 'Lyon', '3,5 jours']);
	});

	it('should keep the commas and spaces of a pasted text in a text field', () => {
		// Arrange
		setup();
		// Act
		const event = paste('12, rue de la Paix');
		// Assert
		expect(event.defaultPrevented).toBe(false);
		expect(control.value).toEqual([]);
	});

	it('should split a pasted text along with the text typed around the caret', () => {
		// Arrange
		setup((h) => (h.type = 'email'));
		type('ab');
		inputElement.setSelectionRange(1, 1);
		// Act
		paste('1,2');
		// Assert
		expect(control.value).toEqual(['a1', '2b']);
	});

	it('should let the browser paste a text without separator', () => {
		// Arrange
		setup();
		// Act
		const event = paste('marie@example.com');
		// Assert
		expect(event.defaultPrevented).toBe(false);
		expect(control.value).toEqual([]);
	});

	it('should display the value written by the form', () => {
		// Arrange
		setup();
		// Act
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		// Assert
		expect(chips()).toHaveLength(2);
	});

	it.each(['Backspace', 'ArrowLeft'])('should move the focus to the last chip on %s at the start of the input', (key) => {
		// Arrange
		setup();
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		type('text');
		setCaret(0);
		// Act
		const event = press(key);
		// Assert
		expect(document.activeElement).toBe(killButtons()[1]);
		expect(event.defaultPrevented).toBe(true);
		expect(control.value).toEqual(['a', 'b']);
	});

	it('should not move the focus when the caret is not at the start of the input', () => {
		// Arrange
		setup();
		control.setValue(['a']);
		fixture.detectChanges();
		type('text');
		setCaret(2);
		// Act
		const event = press('ArrowLeft');
		// Assert
		expect(document.activeElement).toBe(inputElement);
		expect(event.defaultPrevented).toBe(false);
	});

	it('should not move the focus on a held Backspace', () => {
		// Arrange
		setup();
		control.setValue(['a']);
		fixture.detectChanges();
		setCaret(0);
		// Act
		press('Backspace', { repeat: true });
		// Assert
		expect(document.activeElement).toBe(inputElement);
	});

	it('should move the focus between chips with Left and Right, then back to the input', () => {
		// Arrange
		setup();
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		killButtons()[1].focus();
		// Act
		pressOnChip(1, 'ArrowLeft');
		// Assert
		expect(document.activeElement).toBe(killButtons()[0]);
		// Act
		pressOnChip(0, 'ArrowLeft');
		// Assert
		expect(document.activeElement).toBe(killButtons()[0]);
		// Act
		pressOnChip(0, 'ArrowRight');
		pressOnChip(1, 'ArrowRight');
		// Assert
		expect(document.activeElement).toBe(inputElement);
		expect(inputElement.selectionStart).toBe(0);
	});

	it('should skip unkillable chips', () => {
		// Arrange
		setup((h) => (h.unkillableValues = ['b']));
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		setCaret(0);
		// Act
		press('Backspace');
		// Assert
		expect(document.activeElement).toBe(killButtons()[0]);
		expect(control.value).toEqual(['a', 'b']);
	});

	it('should remove the chip on Backspace and move the focus to the previous one', () => {
		// Arrange
		setup();
		control.setValue(['a', 'b', 'c']);
		fixture.detectChanges();
		killButtons()[1].focus();
		// Act
		pressOnChip(1, 'Backspace');
		// Assert
		expect(control.value).toEqual(['a', 'c']);
		expect(document.activeElement).toBe(killButtons()[0]);
	});

	it('should remove the chip on Delete and move the focus to the next one, then to the input', () => {
		// Arrange
		setup();
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		killButtons()[0].focus();
		// Act
		pressOnChip(0, 'Delete');
		// Assert
		expect(control.value).toEqual(['b']);
		expect(document.activeElement).toBe(killButtons()[0]);
		// Act
		pressOnChip(0, 'Delete');
		// Assert
		expect(control.value).toEqual([]);
		expect(document.activeElement).toBe(inputElement);
	});

	it('should remove a single chip on a held Backspace', () => {
		// Arrange
		setup();
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		killButtons()[1].focus();
		// Act
		pressOnChip(1, 'Backspace', { repeat: true });
		// Assert
		expect(control.value).toEqual(['a', 'b']);
	});

	it('should remove a chip with its kill button', () => {
		// Arrange
		setup();
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		// Act
		chips()[0].querySelector<HTMLButtonElement>('.chip-kill')!.click();
		fixture.detectChanges();
		// Assert
		expect(control.value).toEqual(['b']);
	});

	it('should not display a kill button on unkillable chips', () => {
		// Arrange
		setup((h) => (h.unkillableValues = ['b']));
		// Act
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		// Assert
		expect(chips()[0].querySelector('.chip-kill')).not.toBeNull();
		expect(chips()[1].querySelector('.chip-kill')).toBeNull();
	});

	it('should clear every removable chip with the clearer', () => {
		// Arrange
		setup((h) => (h.unkillableValues = ['b']));
		control.setValue(['a', 'b', 'c']);
		fixture.detectChanges();
		// Act
		host.querySelector<HTMLElement>('.chipsField-clear')!.click();
		fixture.detectChanges();
		// Assert
		expect(control.value).toEqual(['b']);
	});

	it('should display the values rejected by the validator as chips in error', () => {
		// Arrange
		setup((h) => (h.isChipValid = (value) => value.includes('@')));
		// Act
		control.setValue(['a@example.com', 'b']);
		fixture.detectChanges();
		// Assert
		expect(chips()[0].classList).not.toContain('palette-critical');
		expect(chips()[1].classList).toContain('palette-critical');
		expect(control.value).toEqual(['a@example.com', 'b']);
	});

	it('should disable the input and hide the kill buttons when the control is disabled', () => {
		// Arrange
		setup();
		control.setValue(['a']);
		// Act
		control.disable();
		fixture.detectChanges();
		// Assert
		expect(inputElement.disabled).toBe(true);
		expect(host.querySelector('.chip-kill')).toBeNull();
		expect(host.querySelector('.chipsField-clear')).toBeNull();
	});

	it('should announce the removed chip', () => {
		// Arrange
		setup();
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
		killButtons()[1].focus();
		// Act
		pressOnChip(1, 'Backspace');
		// Assert
		expect(announce.mock.calls).toEqual([['b deleted', 'polite']]);
	});

	it('should announce the added chip, and whether its format is invalid', () => {
		// Arrange
		setup((h) => (h.isChipValid = (value) => value.includes('@')));
		const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
		// Act
		type('a@example.com');
		press('Enter');
		type('b');
		press('Enter');
		// Assert
		expect(announce.mock.calls).toEqual([
			['a@example.com added', 'polite'],
			['b added, invalid format', 'polite'],
		]);
	});

	it('should announce the number of chips added by a pasted list, and how many are invalid', () => {
		// Arrange
		setup((h) => (h.isChipValid = (value) => value.includes('@')));
		const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
		// Act
		paste('a@example.com\nb@example.com');
		paste('c@example.com\nd\ne');
		// Assert
		expect(announce.mock.calls).toEqual([
			['2 values added', 'polite'],
			['3 values added, 2 with an invalid format', 'polite'],
		]);
	});

	it('should keep a single pasted value already in the list in the input, and announce it', () => {
		// Arrange
		setup((h) => (h.type = 'email'));
		control.setValue(['marie.dupont@example.com']);
		fixture.detectChanges();
		const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
		// Act
		paste('Dupont, Marie <marie.dupont@example.com>');
		// Assert
		expect(control.value).toEqual(['marie.dupont@example.com']);
		expect(inputElement.value).toBe('marie.dupont@example.com');
		expect(announce.mock.calls).toEqual([['marie.dupont@example.com is already in the list', 'polite']]);
	});

	it('should announce the pasted values already in the list, alone or along with the added ones', () => {
		// Arrange
		setup();
		control.setValue(['a', 'b']);
		fixture.detectChanges();
		const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
		// Act
		paste('a\nb');
		paste('a\nc\nd');
		// Assert
		expect(control.value).toEqual(['a', 'b', 'c', 'd']);
		expect(inputElement.value).toBe('');
		expect(announce.mock.calls).toEqual([
			['2 already in the list', 'polite'],
			['2 values added, 1 already in the list', 'polite'],
		]);
	});

	it('should keep a value already in the list in the input on Enter, and announce it', () => {
		// Arrange
		setup();
		control.setValue(['a']);
		fixture.detectChanges();
		const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
		type('a');
		// Act
		const event = press('Enter');
		// Assert
		expect(event.defaultPrevented).toBe(true);
		expect(control.value).toEqual(['a']);
		expect(inputElement.value).toBe('a');
		expect(announce.mock.calls).toEqual([['a is already in the list', 'polite']]);
	});

	it('should drop a value already in the list when the focus leaves the field', () => {
		// Arrange
		setup();
		control.setValue(['a']);
		fixture.detectChanges();
		type('a');
		// Act
		inputElement.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
		fixture.detectChanges();
		// Assert
		expect(control.value).toEqual(['a']);
		expect(inputElement.value).toBe('');
	});

	it('should announce the chips removed by the clear button', () => {
		// Arrange
		setup((h) => (h.unkillableValues = ['c']));
		control.setValue(['a', 'b', 'c']);
		fixture.detectChanges();
		const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue();
		// Act
		host.querySelector<HTMLElement>('.chipsField-clear')!.click();
		fixture.detectChanges();
		// Assert
		expect(control.value).toEqual(['c']);
		expect(announce.mock.calls).toEqual([['2 values deleted', 'polite']]);
	});

	it('should name the list of chips after the label of the field, like the input', async () => {
		// Arrange
		TestBed.configureTestingModule({ imports: [ChipsInputFieldHostComponent] });
		const fieldFixture = TestBed.createComponent(ChipsInputFieldHostComponent);
		// Act
		await fieldFixture.whenStable();
		fieldFixture.detectChanges();
		// Assert
		const element = fieldFixture.nativeElement as HTMLElement;
		const labelledBy = element.querySelector('.chipsField-list')!.getAttribute('aria-labelledby');
		expect(labelledBy).toBeTruthy();
		expect(labelledBy).toBe(element.querySelector('input')!.getAttribute('aria-labelledby'));
		expect(element.querySelector(`#${labelledBy!.split(' ')[0]}`)?.textContent).toContain('Recipients');
	});

	it('should name each delete button after its chip', () => {
		// Arrange
		setup();
		// Act
		control.setValue(['a@example.com', 'b@example.com']);
		fixture.detectChanges();
		// Assert
		const labels = Array.from(host.querySelectorAll('.chip-kill')).map((button) => button.textContent?.trim());
		expect(labels).toEqual(['Delete a@example.com', 'Delete b@example.com']);
	});

	it('should say in the name of a delete button that its chip is invalid', () => {
		// Arrange
		setup((h) => (h.isChipValid = (value) => value.includes('@')));
		// Act
		control.setValue(['a@example.com', 'invalid']);
		fixture.detectChanges();
		// Assert
		const labels = Array.from(host.querySelectorAll('.chip-kill')).map((button) => button.textContent?.trim());
		expect(labels).toEqual(['Delete a@example.com', 'Delete invalid, invalid format']);
	});

	it('should mark the control as touched when the focus leaves the field', () => {
		// Arrange
		setup();
		// Act
		inputElement.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
		// Assert
		expect(control.touched).toBe(true);
	});

	it('should not mark the control as touched when the focus moves to the clear button', () => {
		// Arrange
		setup();
		control.setValue(['a']);
		fixture.detectChanges();
		const clearButton = host.querySelector<HTMLElement>('.chipsField-clear')!;
		// Act
		inputElement.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: clearButton }));
		// Assert
		expect(control.touched).toBe(false);
	});
});

@Component({
	selector: 'lu-chips-input-signal-host',
	imports: [FormField, ChipsInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<lu-chips-input hasClearer [formField]="valuesForm" />`,
})
class ChipsInputSignalHostComponent {
	readonly values = signal<string[]>(['a']);
	// The native required validator accepts an empty array: minLength rejects it
	readonly valuesForm = form(this.values, (path) => {
		required(path);
		minLength(path, 1);
	});
}

describe(`${ChipsInputComponent.name} with signal forms`, () => {
	let fixture: ComponentFixture<ChipsInputSignalHostComponent>;
	let host: ChipsInputSignalHostComponent;
	let element: HTMLElement;

	const press = (key: string) => {
		element.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
		fixture.detectChanges();
	};

	const type = (text: string) => {
		const input = element.querySelector('input')!;
		input.value = text;
		input.dispatchEvent(new Event('input'));
		fixture.detectChanges();
	};

	const chipValues = () => Array.from(element.querySelectorAll('.chipsField-chip .chip-content')).map((chip) => chip.textContent?.trim());

	beforeEach(async () => {
		TestBed.configureTestingModule({ imports: [ChipsInputSignalHostComponent] });
		fixture = TestBed.createComponent(ChipsInputSignalHostComponent);
		host = fixture.componentInstance;
		element = fixture.nativeElement as HTMLElement;
		fixture.detectChanges();
		await fixture.whenStable();
	});

	it('should display the value of the form, and follow its changes', async () => {
		// Assert
		expect(chipValues()).toEqual(['a']);
		// Act
		host.values.set(['b', 'c']);
		fixture.detectChanges();
		await fixture.whenStable();
		// Assert
		expect(chipValues()).toEqual(['b', 'c']);
	});

	it('should write the added and removed chips into the form, and update its validation', () => {
		// Act
		type('b');
		press('Enter');
		// Assert
		expect(host.values()).toEqual(['a', 'b']);
		// Act
		element.querySelector<HTMLElement>('.chipsField-clear')!.click();
		fixture.detectChanges();
		// Assert
		expect(host.values()).toEqual([]);
		expect(host.valuesForm().invalid()).toBe(true);
	});

	it('should mark the field as touched when the focus leaves it', () => {
		// Act
		element.querySelector('input')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
		fixture.detectChanges();
		// Assert
		expect(host.valuesForm().touched()).toBe(true);
	});
});
