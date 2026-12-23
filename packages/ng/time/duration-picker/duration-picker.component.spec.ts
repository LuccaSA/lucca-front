import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { ISO8601Duration } from '../core/date-primitives';
import { DurationPickerComponent } from './duration-picker.component';

@Component({
	selector: 'lu-duration-picker-ngmodel-test',
	imports: [DurationPickerComponent, FormFieldComponent, FormsModule],
	template: `
		<lu-form-field label="Label" tooltip="Tooltip message" inlineMessage="Helper text" inlineMessageState="default">
			<lu-duration-picker [(ngModel)]="value" />
		</lu-form-field>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DurationPickerNgModelTestComponent {
	value: string | null = null;
}

@Component({
	selector: 'lu-duration-picker-formcontrol-test',
	imports: [DurationPickerComponent, FormFieldComponent, ReactiveFormsModule],
	template: `
		<lu-form-field label="Label" tooltip="Tooltip message" inlineMessage="Helper text" inlineMessageState="default">
			<lu-duration-picker [formControl]="control" />
		</lu-form-field>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DurationPickerFormControlTestComponent {
	control = new FormControl<string | null>(null);
}

@Component({
	selector: 'lu-duration-picker-formcontrol-max-test',
	imports: [DurationPickerComponent, FormFieldComponent, ReactiveFormsModule],
	template: `
		<lu-form-field label="Label" tooltip="Tooltip message" inlineMessage="Helper text" inlineMessageState="default">
			<lu-duration-picker [formControl]="control" max="PT9999H" />
		</lu-form-field>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DurationPickerFormControlMaxTestComponent {
	control = new FormControl<string | null>(null);
}

@Component({
	selector: 'lu-duration-picker-configurable-test',
	imports: [DurationPickerComponent, ReactiveFormsModule],
	template: `<lu-duration-picker [formControl]="control" [max]="max" [step]="step" />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DurationPickerConfigurableTestComponent {
	control = new FormControl<string | null>(null);
	max: ISO8601Duration | undefined = 'PT99H';
	step: ISO8601Duration | null = null;
}

@Component({
	selector: 'lu-duration-picker-days-test',
	imports: [DurationPickerComponent, ReactiveFormsModule],
	template: `<lu-duration-picker [formControl]="control" unit="days" [max]="max" [step]="step" displayArrows />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DurationPickerDaysTestComponent {
	control = new FormControl<string | null>(null);
	max: ISO8601Duration | undefined = undefined;
	step: ISO8601Duration | null = null;
}

const classSpan = '.timePicker-fieldset-group-textfield-display';
const classInput = '.timePicker-fieldset-group-textfield-input';

function getDisplayTexts(fixture: ComponentFixture<unknown>): { hours: string; minutes: string } {
	const inputs = (fixture.nativeElement as HTMLElement).querySelectorAll(classSpan);
	expect(inputs.length).toBeGreaterThanOrEqual(2);
	return {
		hours: inputs[0].getAttribute('data-content-before')!,
		minutes: inputs[1].getAttribute('data-content-before')!,
	};
}

function getInputs(fixture: ComponentFixture<unknown>): { hours: HTMLInputElement; minutes: HTMLInputElement } {
	const inputs = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(classInput);
	return { hours: inputs[0], minutes: inputs[1] };
}

function typeInPart(value: string, input: HTMLInputElement, fixture: ComponentFixture<unknown>): void {
	input.value = value;
	input.dispatchEvent(new InputEvent('input', { data: value.slice(-1), inputType: 'insertText', bubbles: true }));
	fixture.detectChanges();
}

/** Types one more character onto whatever the field currently holds, as a keystroke would. */
function appendToPart(char: string, input: HTMLInputElement, fixture: ComponentFixture<unknown>): void {
	input.value += char;
	input.dispatchEvent(new InputEvent('input', { data: char, inputType: 'insertText', bubbles: true }));
	fixture.detectChanges();
}

function pressKey(key: string, input: HTMLInputElement, fixture: ComponentFixture<unknown>): void {
	input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
	fixture.detectChanges();
}

/** Focuses the field the way a click does: the caret lands in it, its content is not left selected. */
function focusPart(input: HTMLInputElement, fixture: ComponentFixture<unknown>): void {
	input.dispatchEvent(new FocusEvent('focus'));
	fixture.detectChanges();
}

/** The picker shakes to tell a keystroke it refused. */
function isShaking(fixture: ComponentFixture<unknown>): boolean {
	return (fixture.nativeElement as HTMLElement).querySelector('.timePicker')!.classList.contains('pr-u-animatedShake');
}

function createConfigurableHost(value: string | null, options: { max?: ISO8601Duration | undefined; step?: ISO8601Duration } = {}): ComponentFixture<DurationPickerConfigurableTestComponent> {
	TestBed.configureTestingModule({ imports: [DurationPickerConfigurableTestComponent] });
	const fixture = TestBed.createComponent(DurationPickerConfigurableTestComponent);
	fixture.componentInstance.control = new FormControl(value);
	fixture.componentInstance.max = 'max' in options ? options.max : 'PT99H';
	fixture.componentInstance.step = options.step ?? null;
	fixture.detectChanges();
	return fixture;
}

function createDaysHost(value: string | null, options: { max?: ISO8601Duration; step?: ISO8601Duration } = {}): ComponentFixture<DurationPickerDaysTestComponent> {
	TestBed.configureTestingModule({ imports: [DurationPickerDaysTestComponent] });
	const fixture = TestBed.createComponent(DurationPickerDaysTestComponent);
	fixture.componentInstance.control = new FormControl(value);
	fixture.componentInstance.max = options.max;
	fixture.componentInstance.step = options.step ?? null;
	fixture.detectChanges();
	return fixture;
}

function getDaysInput(fixture: ComponentFixture<unknown>): HTMLInputElement {
	return (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(classInput)!;
}

function getDaysDisplay(fixture: ComponentFixture<unknown>): string {
	return (fixture.nativeElement as HTMLElement).querySelector(classSpan)!.getAttribute('data-content-before')!;
}

describe('DurationPickerComponent', () => {
	it('should render with empty ngModel (null)', async () => {
		const fixture = TestBed.createComponent(DurationPickerNgModelTestComponent);
		fixture.componentInstance.value = null;
		fixture.detectChanges();
		await fixture.whenStable();

		const { hours, minutes } = getDisplayTexts(fixture);
		expect(hours).toBe('');
		expect(minutes).toBe('');
	});

	it('should render with filled ngModel', async () => {
		const fixture = TestBed.createComponent(DurationPickerNgModelTestComponent);
		fixture.componentInstance.value = 'PT1H';
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();

		const { hours, minutes } = getDisplayTexts(fixture);
		expect(hours).toBe('1');
		expect(minutes).toBe('00');
	});

	it('should render with empty formControl (null)', async () => {
		const fixture = TestBed.createComponent(DurationPickerFormControlTestComponent);
		fixture.detectChanges();
		await fixture.whenStable();

		const { hours, minutes } = getDisplayTexts(fixture);
		expect(hours).toBe('');
		expect(minutes).toBe('');
	});

	it('should render with filled formControl', async () => {
		const fixture = TestBed.createComponent(DurationPickerFormControlTestComponent);
		fixture.componentInstance.control = new FormControl('PT1H');
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();

		const { hours, minutes } = getDisplayTexts(fixture);
		expect(hours).toBe('1');
		expect(minutes).toBe('00');
	});

	it('should render with 1000 hours when max allows it', async () => {
		const fixture = TestBed.createComponent(DurationPickerFormControlMaxTestComponent);
		fixture.componentInstance.control = new FormControl('PT1000H');
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();

		const { hours, minutes } = getDisplayTexts(fixture);
		expect(hours).toBe('1000');
		expect(minutes).toBe('00');
	});

	describe('value emission', () => {
		it('should emit the ISO duration once hours and minutes are entered', async () => {
			// Arrange
			const fixture = TestBed.createComponent(DurationPickerNgModelTestComponent);
			fixture.detectChanges();
			await fixture.whenStable();
			const inputs = getInputs(fixture);

			// Act
			typeInPart('2', inputs.hours, fixture);
			typeInPart('30', inputs.minutes, fixture);
			await fixture.whenStable();

			// Assert
			expect(fixture.componentInstance.value).toBe('PT2H30M');
		});

		it('should emit the ISO duration on the form control once hours and minutes are entered', () => {
			// Arrange
			const fixture = createConfigurableHost(null);
			const inputs = getInputs(fixture);

			// Act
			typeInPart('2', inputs.hours, fixture);
			typeInPart('30', inputs.minutes, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT2H30M');
		});

		it('should emit a durationChange event with its source when typing', () => {
			// Arrange
			const fixture = createConfigurableHost('PT1H0M');
			const picker = fixture.debugElement.query(By.directive(DurationPickerComponent)).componentInstance as DurationPickerComponent;
			const durationChange = vi.fn();
			picker.durationChange.subscribe((event) => durationChange(event));

			// Act
			typeInPart('30', getInputs(fixture).minutes, fixture);

			// Assert
			expect(durationChange).toHaveBeenCalledExactlyOnceWith({
				previousValue: 'PT1H0M',
				value: 'PT1H30M',
				source: 'input',
			});
		});
	});

	describe('days unit', () => {
		it('should render a single field with the day unit', () => {
			// Arrange & Act
			const fixture = createDaysHost('P0.5D', { step: 'P0.5D' });

			// Assert
			expect((fixture.nativeElement as HTMLElement).querySelectorAll(classInput)).toHaveLength(1);
			expect(getDaysDisplay(fixture)).toBe('0.5');
			expect((fixture.nativeElement as HTMLElement).querySelector('.timePicker-fieldset-unit')?.getAttribute('data-content-before')).toBe('d');
		});

		it('should render an empty field with an empty form control', () => {
			// Arrange & Act
			const fixture = createDaysHost(null, { step: 'P0.5D' });

			// Assert
			expect(getDaysDisplay(fixture)).toBe('');
		});

		it('should display a duration expressed in hours as a number of days', () => {
			// Arrange & Act
			const fixture = createDaysHost('PT12H', { step: 'P0.5D' });

			// Assert
			expect(getDaysDisplay(fixture)).toBe('0.5');
		});

		it('should emit the ISO duration in days when typing', () => {
			// Arrange
			const fixture = createDaysHost(null, { step: 'P0.5D' });

			// Act
			typeInPart('0.5', getDaysInput(fixture), fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P0.5D');
		});

		it('should keep a typed value that is off the step', () => {
			// Arrange
			const fixture = createDaysHost(null, { step: 'P0.25D' });

			// Act
			typeInPart('0.3', getDaysInput(fixture), fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P0.3D');
		});

		it('should drop the decimals the step does not allow', () => {
			// Arrange
			const fixture = createDaysHost(null, { step: 'P0.5D' });

			// Act
			typeInPart('0.25', getDaysInput(fixture), fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P0.2D');
		});

		it('should not prepend the leading zero of the current value when typing a digit', () => {
			// Arrange
			const fixture = createDaysHost('P0D');

			// Act: the field already shows 0 and the caret sits after it
			typeInPart('03', getDaysInput(fixture), fixture);

			// Assert
			expect(getDaysDisplay(fixture)).toBe('3');
			expect(fixture.componentInstance.control.value).toBe('P3D');
		});

		it('should keep a lone zero while a decimal value is being typed', () => {
			// Arrange
			const fixture = createDaysHost(null, { step: 'P0.5D' });

			// Act
			typeInPart('0.5', getDaysInput(fixture), fixture);

			// Assert
			expect(getDaysDisplay(fixture)).toBe('0.5');
		});

		it('should complete the value when a decimal is retyped after being erased', () => {
			// Arrange
			const fixture = createDaysHost(null, { step: 'P0.5D' });
			const input = getDaysInput(fixture);
			typeInPart('2.5', input, fixture);

			// Act: erasing the decimal leaves `2.`, which parses back to 2 — the next digit must still land on `2.`
			typeInPart('2.', input, fixture);
			appendToPart('5', input, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P2.5D');
		});

		it('should start the value over on the first digit typed after a focus', () => {
			// Arrange
			const fixture = createDaysHost('P3D');
			const input = getDaysInput(fixture);

			// Act: the caret lands after the `3`, where the browser would otherwise make it `30`
			focusPart(input, fixture);
			appendToPart('0', input, fixture);

			// Assert
			expect(getDaysDisplay(fixture)).toBe('0');
			expect(fixture.componentInstance.control.value).toBe('P0D');
		});

		it('should append the digits typed after the first one', () => {
			// Arrange
			const fixture = createDaysHost('P3D');
			const input = getDaysInput(fixture);

			// Act
			focusPart(input, fixture);
			appendToPart('1', input, fixture);
			appendToPart('2', input, fixture);

			// Assert
			expect(getDaysDisplay(fixture)).toBe('12');
			expect(fixture.componentInstance.control.value).toBe('P12D');
		});

		it('should not shake when the typed digit is accepted', () => {
			// Arrange
			const fixture = createDaysHost('P0D');
			const input = getDaysInput(fixture);

			// Act
			focusPart(input, fixture);
			appendToPart('3', input, fixture);

			// Assert
			expect(getDaysDisplay(fixture)).toBe('3');
			expect(isShaking(fixture)).toBe(false);
		});

		it('should not shake when the typed decimal separator is the other one', () => {
			// Arrange
			const fixture = createDaysHost('P0D', { step: 'P0.5D' });
			const input = getDaysInput(fixture);

			// Act: `,` is accepted and written as the separator of the locale
			focusPart(input, fixture);
			appendToPart('0', input, fixture);
			appendToPart(',', input, fixture);

			// Assert
			expect(getDaysDisplay(fixture)).toBe('0.');
			expect(isShaking(fixture)).toBe(false);
		});

		it('should shake and keep the value when a character the field refuses is typed', () => {
			// Arrange
			const fixture = createDaysHost('P3D');
			const input = getDaysInput(fixture);

			// Act
			appendToPart('a', input, fixture);

			// Assert
			expect(getDaysDisplay(fixture)).toBe('3');
			expect(isShaking(fixture)).toBe(true);
		});

		it('should increment by the step', () => {
			// Arrange
			const fixture = createDaysHost('P0.5D', { step: 'P0.25D' });

			// Act
			pressKey('ArrowUp', getDaysInput(fixture), fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P0.75D');
		});

		it('should snap to the step when the current value is off-step', () => {
			// Arrange
			const fixture = createDaysHost('P0.3D', { step: 'P0.25D' });

			// Act
			pressKey('ArrowUp', getDaysInput(fixture), fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P0.5D');
		});

		it('should increment by a whole day when no step is set', () => {
			// Arrange
			const fixture = createDaysHost('P1D');

			// Act
			pressKey('ArrowUp', getDaysInput(fixture), fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P2D');
		});

		it('should clamp to zero when decrementing below zero', () => {
			// Arrange
			const fixture = createDaysHost('P0D', { step: 'P0.25D' });

			// Act
			pressKey('ArrowDown', getDaysInput(fixture), fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P0D');
		});

		it('should clamp to max when incrementing past it', () => {
			// Arrange
			const fixture = createDaysHost('P2D', { max: 'P2D', step: 'P0.5D' });

			// Act
			pressKey('ArrowUp', getDaysInput(fixture), fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P2D');
		});

		it('should clamp to max when typing a greater value', () => {
			// Arrange
			const fixture = createDaysHost(null, { max: 'P10D' });

			// Act
			typeInPart('99', getDaysInput(fixture), fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('P10D');
		});

		it('should emit a durationChange event for the days part', () => {
			// Arrange
			const fixture = createDaysHost('P1D', { step: 'P1D' });
			const picker = fixture.debugElement.query(By.directive(DurationPickerComponent)).componentInstance as DurationPickerComponent;
			const durationChange = vi.fn();
			picker.durationChange.subscribe((event) => durationChange(event));

			// Act
			pressKey('ArrowUp', getDaysInput(fixture), fixture);

			// Assert
			expect(durationChange).toHaveBeenCalledExactlyOnceWith({
				previousValue: 'P1D',
				value: 'P2D',
				source: 'control',
				part: 'days',
				direction: 'up',
			});
		});
	});

	describe('max boundary', () => {
		it('should clamp to max when typing more hours than max allows', () => {
			// Arrange
			const fixture = createConfigurableHost('PT1H30M', { max: 'PT9H' });

			// Act
			typeInPart('10', getInputs(fixture).hours, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT9H0M');
		});

		it('should clamp to max when incrementing the hours past it', () => {
			// Arrange
			const fixture = createConfigurableHost('PT9H0M', { max: 'PT9H' });

			// Act
			pressKey('ArrowUp', getInputs(fixture).hours, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT9H0M');
		});

		it('should fall back to the default max when max is undefined, as signal forms bind it without a max() rule', () => {
			// Arrange
			const fixture = createConfigurableHost('PT99H0M', { max: undefined });

			// Act
			pressKey('ArrowUp', getInputs(fixture).hours, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT99H0M');
		});

		it('should keep a value equal to max untouched', () => {
			// Arrange & Act
			const fixture = createConfigurableHost('PT9H0M', { max: 'PT9H' });

			// Assert
			expect(getDisplayTexts(fixture)).toEqual({ hours: '9', minutes: '00' });
			expect(fixture.componentInstance.control.value).toBe('PT9H0M');
		});
	});

	describe('min boundary', () => {
		it('should clamp to zero when decrementing the hours below it', () => {
			// Arrange
			const fixture = createConfigurableHost('PT0H0M', { max: 'PT9H' });

			// Act
			pressKey('ArrowDown', getInputs(fixture).hours, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT0H0M');
		});

		it('should clamp to zero when decrementing the minutes below it', () => {
			// Arrange
			const fixture = createConfigurableHost('PT0H0M', { max: 'PT9H' });

			// Act
			pressKey('ArrowDown', getInputs(fixture).minutes, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT0H0M');
		});

		it('should borrow from the hours when decrementing the minutes below zero', () => {
			// Arrange
			const fixture = createConfigurableHost('PT1H0M');

			// Act
			pressKey('ArrowDown', getInputs(fixture).minutes, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT0H59M');
		});
	});

	describe('granularity', () => {
		it('should increment the minutes by the step', () => {
			// Arrange
			const fixture = createConfigurableHost('PT1H0M', { step: 'PT15M' });

			// Act
			pressKey('ArrowUp', getInputs(fixture).minutes, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT1H15M');
		});

		it('should snap the minutes to the step when the current value is off-step', () => {
			// Arrange
			const fixture = createConfigurableHost('PT1H20M', { step: 'PT15M' });

			// Act
			pressKey('ArrowUp', getInputs(fixture).minutes, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT1H30M');
		});

		it('should ignore the minutes arrows when the step has no minutes part', () => {
			// Arrange
			const fixture = createConfigurableHost('PT1H0M', { step: 'PT1H' });

			// Act
			pressKey('ArrowUp', getInputs(fixture).minutes, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT1H0M');
		});

		it('should increment the hours by the step', () => {
			// Arrange
			const fixture = createConfigurableHost('PT1H0M', { step: 'PT2H' });

			// Act
			pressKey('ArrowUp', getInputs(fixture).hours, fixture);

			// Assert
			expect(fixture.componentInstance.control.value).toBe('PT2H0M');
		});
	});
});
