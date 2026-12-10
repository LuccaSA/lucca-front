import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { addDays } from 'date-fns';
import { CalendarMode } from '../calendar2/calendar-mode';
import { DATE_FORMAT, DateFormat } from '../date2.type';
import { DateInputComponent } from './date-input.component';

registerLocaleData(localeFr, 'fr-FR');

@Component({
	template: `<lu-date-input [(value)]="value" [disabled]="disabled()" [min]="min" [max]="max" [mode]="mode" [format]="format" [humanized]="humanized" />`,
	imports: [DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
	value: Date | null = null;
	readonly disabled = signal(false);
	min: Date | null = null;
	max: Date | null = null;
	mode: CalendarMode = 'day';
	format: DateFormat = DATE_FORMAT.DATE;
	humanized = false;
}

@Component({
	template: `<lu-date-input [(value)]="value" mode="week" [min]="min" />`,
	imports: [DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class WeekHostComponent {
	value: Date | null = null;
	min: Date | null = null;
}

@Component({
	template: `<lu-date-input [(value)]="value" [mode]="mode()" [calendarMode]="calendarMode()" />`,
	imports: [DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class CalendarModeHostComponent {
	readonly value = signal<Date | null>(null);
	readonly mode = signal<CalendarMode>('day');
	readonly calendarMode = signal<CalendarMode | null>(null);
}

@Component({
	template: `<lu-date-input [formControl]="formControl" [(calendarMode)]="calendarMode" />`,
	imports: [ReactiveFormsModule, DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class CalendarModeTwoWayHostComponent {
	readonly formControl = new FormControl<Date | null>(null);
	readonly calendarMode = signal<CalendarMode | null>(null);
}

@Component({
	template: `<lu-date-input [formControl]="formControl" />`,
	imports: [ReactiveFormsModule, DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class FormControlHostComponent {
	formControl = new FormControl<Date | null>(null);
}

@Component({
	template: `<lu-date-input [formControl]="formControl" [defaultValue]="defaultValue" [min]="min()" clearable />`,
	imports: [ReactiveFormsModule, DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DefaultValueHostComponent {
	readonly defaultValue = new Date('2024-01-01T00:00:00.000Z');
	readonly min = signal<Date | null>(null);
	readonly formControl = new FormControl<Date | null>(new Date('2024-01-01T00:00:00.000Z'));
}

@Component({
	template: `<lu-date-input [formField]="dateForm" />`,
	imports: [FormField, DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SignalFormsHostComponent {
	readonly date = signal<Date | null>(new Date(2024, 2, 15));
	readonly dateForm = form(this.date);
}

@Component({
	template: `<lu-date-input [(value)]="value" clearBehavior="reset" />`,
	imports: [DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class ResetBehaviorHostComponent {
	value: Date | null = new Date(2024, 2, 15);
}

describe('DateInputComponent', () => {
	let fixture: ComponentFixture<HostComponent>;

	function createHost(
		value: Date | null = null,
		min: Date | null = null,
		max: Date | null = null,
		options: { mode?: CalendarMode; format?: DateFormat; humanized?: boolean; disabled?: boolean } = {},
	): HTMLInputElement {
		TestBed.configureTestingModule({
			imports: [HostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		fixture = TestBed.createComponent(HostComponent);
		fixture.componentInstance.value = value;
		fixture.componentInstance.disabled.set(options.disabled ?? false);
		fixture.componentInstance.min = min;
		fixture.componentInstance.max = max;
		fixture.componentInstance.mode = options.mode ?? 'day';
		fixture.componentInstance.format = options.format ?? DATE_FORMAT.DATE;
		fixture.componentInstance.humanized = options.humanized ?? false;
		fixture.detectChanges();

		return (fixture.nativeElement as HTMLElement).querySelector('[data-testid="lu-date-input"]') as HTMLInputElement;
	}

	function typeInElement(value: string, input: HTMLInputElement): void {
		input.value = value;
		input.dispatchEvent(new Event('input'));
		fixture.detectChanges();
	}

	it('should emit null when user clear the input', () => {
		const input = createHost(null);
		expect(input).toBeTruthy();

		typeInElement('', input);

		expect(fixture.componentInstance.value).toBeNull();
	});

	it('should emit the parsed date when user enters a valid date', () => {
		// Arrange
		const input = createHost(null);

		// Act
		typeInElement('15/03/2024', input);

		// Assert
		expect(fixture.componentInstance.value).toEqual(new Date(2024, 2, 15));
	});

	it('should not emit value at init if null value', fakeAsync(() => {
		createHost(null);

		tick();
	}));

	it('should not emit value at init if there is a value', fakeAsync(() => {
		createHost(null);

		tick();
	}));

	describe('week mode', () => {
		let weekFixture: ComponentFixture<WeekHostComponent>;

		function createWeekHost(value: Date | null = null, min: Date | null = null): HTMLInputElement {
			TestBed.configureTestingModule({
				imports: [WeekHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});

			weekFixture = TestBed.createComponent(WeekHostComponent);
			weekFixture.componentInstance.value = value;
			weekFixture.componentInstance.min = min;
			weekFixture.detectChanges();

			return (weekFixture.nativeElement as HTMLElement).querySelector('[data-testid="lu-date-input"]') as HTMLInputElement;
		}

		function typeInWeekElement(value: string, input: HTMLInputElement): void {
			input.value = value;
			input.dispatchEvent(new Event('input'));
			weekFixture.detectChanges();
		}

		it('should handle typed in week number', () => {
			const input = createWeekHost(null);

			// Week 30 2026 => Should be July, Thursday 23rd 2026
			typeInWeekElement('30 2026', input);

			expect(weekFixture.componentInstance.value).toEqual(new Date(2026, 6, 23));
		});
	});

	describe('granularity', () => {
		it('should use a month/year placeholder and parse a month in month mode', () => {
			// Arrange
			const input = createHost(null, null, null, { mode: 'month' });

			// Assert
			expect(input.getAttribute('placeholder')).toBe('MM/AAAA');

			// Act
			typeInElement('03/2024', input);

			// Assert
			expect(fixture.componentInstance.value?.getFullYear()).toBe(2024);
			expect(fixture.componentInstance.value?.getMonth()).toBe(2);
		});

		it('should use a year placeholder and parse a year in year mode', () => {
			// Arrange
			const input = createHost(null, null, null, { mode: 'year' });

			// Assert
			expect(input.getAttribute('placeholder')).toBe('AAAA');

			// Act
			typeInElement('2024', input);

			// Assert
			expect(fixture.componentInstance.value?.getFullYear()).toBe(2024);
		});
	});

	describe('disabled state', () => {
		it('should disable the input when disabled is set', () => {
			// Arrange
			// Act
			const input = createHost(null, null, null, { disabled: true });

			// Assert
			expect(input.disabled).toBe(true);
		});

		it('should enable the input back when disabled is unset', async () => {
			// Arrange
			const input = createHost(null, null, null, { disabled: true });

			// Act
			fixture.componentInstance.disabled.set(false);
			await fixture.whenStable();

			// Assert
			expect(input.disabled).toBe(false);
		});

		it('should disable the calendar toggle button when disabled is set', () => {
			// Arrange
			// Act
			createHost(null, null, null, { disabled: true });
			const toggle = (fixture.nativeElement as HTMLElement).querySelector('.textField-input-affix-toggle') as HTMLButtonElement;

			// Assert
			expect(toggle.disabled).toBe(true);
		});
	});

	describe('humanized', () => {
		const numericFormat = (date: Date) => new Intl.DateTimeFormat('fr-FR').format(date);

		it('should display the natural language value when the input is not focused', () => {
			const today = new Date();

			const input = createHost(today, null, null, { humanized: true });

			expect(input.value).toBe('Aujourd\u2019hui');
		});

		it('should display the numeric value while the input is focused', () => {
			const today = new Date();
			const input = createHost(today, null, null, { humanized: true });

			input.dispatchEvent(new Event('focus'));
			fixture.detectChanges();

			expect(input.value).toBe(numericFormat(today));
		});

		it('should display the natural language value back on blur', () => {
			const tomorrow = addDays(new Date(), 1);
			const input = createHost(tomorrow, null, null, { humanized: true });

			input.dispatchEvent(new Event('focus'));
			fixture.detectChanges();
			input.dispatchEvent(new Event('blur'));
			fixture.detectChanges();

			expect(input.value).toBe('Demain');
		});

		it('should keep the numeric value for a date that has no natural language equivalent', () => {
			const inThreeDays = addDays(new Date(), 3);

			const input = createHost(inThreeDays, null, null, { humanized: true });

			expect(input.value).toBe(numericFormat(inThreeDays));
		});

		it('should display the short month name in month mode', () => {
			const input = createHost(new Date(2026, 2, 15), null, null, { humanized: true, mode: 'month' });

			expect(input.value).toBe('Mars 2026');
		});

		it('should keep the numeric value when the option is off', () => {
			const today = new Date();

			const input = createHost(today);

			expect(input.value).toBe(numericFormat(today));
		});

		it('should keep the date value while displaying a natural language value', () => {
			const today = new Date();

			createHost(today, null, null, { humanized: true });

			expect(fixture.componentInstance.value).toBe(today);
		});
	});

	describe('touched state', () => {
		let formControlFixture: ComponentFixture<FormControlHostComponent>;

		function createFormControlHost(formControl: FormControl<Date | null>): HTMLInputElement {
			TestBed.configureTestingModule({
				imports: [FormControlHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});

			formControlFixture = TestBed.createComponent(FormControlHostComponent);
			formControlFixture.componentInstance.formControl = formControl;
			formControlFixture.detectChanges();

			return (formControlFixture.nativeElement as HTMLElement).querySelector('[data-testid="lu-date-input"]') as HTMLInputElement;
		}

		function openCalendar(input: HTMLInputElement): void {
			input.focus();
			input.click();
			formControlFixture.detectChanges();
		}

		// The calendar is rendered in the overlay container, outside of the fixture
		function getDayButton(): HTMLButtonElement {
			return document.querySelector('.calendar-table-body-row-cell-action:not([aria-disabled])') as HTMLButtonElement;
		}

		it('should mark the control as touched when the focus leaves the input', () => {
			const formControl = new FormControl<Date | null>(null, Validators.required);
			const input = createFormControlHost(formControl);

			input.focus();
			input.blur();
			formControlFixture.detectChanges();

			expect(formControl.touched).toBe(true);
		});

		it('should not mark the control as touched when the focus moves from the input to the calendar', () => {
			const formControl = new FormControl<Date | null>(null, Validators.required);
			const input = createFormControlHost(formControl);
			openCalendar(input);

			getDayButton().focus();
			formControlFixture.detectChanges();

			expect(formControl.touched).toBe(false);
		});

		it('should mark the control as touched with the picked date once the calendar closes', () => {
			const formControl = new FormControl<Date | null>(null, Validators.required);
			const input = createFormControlHost(formControl);
			openCalendar(input);
			const dayButton = getDayButton();
			dayButton.focus();
			formControlFixture.detectChanges();
			dayButton.click();
			formControlFixture.detectChanges();

			expect(formControl.touched).toBe(true);
			expect(formControl.valid).toBe(true);
		});

		it('should mark the control as touched when the calendar closes without the focus going back to the input', () => {
			const formControl = new FormControl<Date | null>(null, Validators.required);
			const input = createFormControlHost(formControl);
			openCalendar(input);
			getDayButton().focus();
			formControlFixture.detectChanges();

			formControlFixture.debugElement.query(By.directive(PopoverDirective)).injector.get(PopoverDirective).close();
			formControlFixture.detectChanges();

			expect(formControl.touched).toBe(true);
		});

		describe('while the calendar is open', () => {
			let outsideField: HTMLInputElement;

			beforeEach(() => {
				outsideField = document.createElement('input');
				document.body.appendChild(outsideField);
			});

			afterEach(() => outsideField.remove());

			it('should mark the control as touched when the focus leaves the input with the keyboard', () => {
				const formControl = new FormControl<Date | null>(null, Validators.required);
				const input = createFormControlHost(formControl);
				openCalendar(input);

				input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outsideField }));
				formControlFixture.detectChanges();

				expect(formControl.touched).toBe(true);
			});

			it('should not mark the control as touched when the newly focused element is unknown', () => {
				const formControl = new FormControl<Date | null>(null, Validators.required);
				const input = createFormControlHost(formControl);
				openCalendar(input);

				// Safari does not focus clicked buttons, so clicking a day blurs the input without related target
				input.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
				formControlFixture.detectChanges();

				expect(formControl.touched).toBe(false);
			});
		});
	});

	describe('calendarMode', () => {
		function createCalendarModeHost(): { host: ComponentFixture<CalendarModeHostComponent>; dateInput: DateInputComponent } {
			TestBed.configureTestingModule({
				imports: [CalendarModeHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});

			const host = TestBed.createComponent(CalendarModeHostComponent);
			host.detectChanges();

			return { host, dateInput: host.debugElement.query(By.directive(DateInputComponent)).componentInstance as DateInputComponent };
		}

		it('should fall back to mode when calendarMode is not set', () => {
			const { host, dateInput } = createCalendarModeHost();

			host.componentInstance.mode.set('month');
			host.detectChanges();

			expect(dateInput.calendarMode()).toBe('month');
		});

		it('should follow mode when it changes after init', () => {
			const { host, dateInput } = createCalendarModeHost();

			host.componentInstance.mode.set('year');
			host.detectChanges();

			expect(dateInput.calendarMode()).toBe('year');
		});

		it('should give precedence to an explicit calendarMode over mode', () => {
			const { host, dateInput } = createCalendarModeHost();

			host.componentInstance.calendarMode.set('year');
			host.componentInstance.mode.set('month');
			host.detectChanges();

			expect(dateInput.calendarMode()).toBe('year');
		});

		it('should fall back to mode when calendarMode is reset to null', () => {
			const { host, dateInput } = createCalendarModeHost();

			host.componentInstance.calendarMode.set('year');
			host.detectChanges();
			host.componentInstance.calendarMode.set(null);
			host.detectChanges();

			expect(dateInput.calendarMode()).toBe('day');
		});

		it('should keep an internal navigation until its sources change', () => {
			const { host, dateInput } = createCalendarModeHost();

			dateInput.calendarMode.set('year');
			host.detectChanges();

			expect(dateInput.calendarMode()).toBe('year');

			host.componentInstance.mode.set('month');
			host.detectChanges();

			expect(dateInput.calendarMode()).toBe('month');
		});

		it('should write the calendar navigation back through [(calendarMode)]', () => {
			TestBed.configureTestingModule({
				imports: [CalendarModeTwoWayHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});
			const host = TestBed.createComponent(CalendarModeTwoWayHostComponent);
			host.detectChanges();
			const dateInput = host.debugElement.query(By.directive(DateInputComponent)).componentInstance as DateInputComponent & { changeCalendarMode(calendarMode: CalendarMode | null): void };

			dateInput.changeCalendarMode('year');
			host.detectChanges();

			expect(host.componentInstance.calendarMode()).toBe('year');
			expect(dateInput.calendarMode()).toBe('year');
		});
	});

	describe('defaultValue', () => {
		function createDefaultValueHost(): { host: ComponentFixture<DefaultValueHostComponent>; dateInput: DateInputComponent } {
			TestBed.configureTestingModule({
				imports: [DefaultValueHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});
			const host = TestBed.createComponent(DefaultValueHostComponent);
			host.detectChanges();
			return { host, dateInput: host.debugElement.query(By.directive(DateInputComponent)).componentInstance as DateInputComponent };
		}

		function clearer(host: ComponentFixture<DefaultValueHostComponent>): HTMLElement | null {
			return (host.nativeElement as HTMLElement).querySelector('lu-clear');
		}

		it('should not offer to clear the default value', () => {
			const { host, dateInput } = createDefaultValueHost();

			expect(dateInput.isFilterPillDefault()).toBe(true);
			expect(clearer(host)).toBeNull();
		});

		it('should restore the default value when clearing', () => {
			const { host, dateInput } = createDefaultValueHost();
			host.componentInstance.formControl.setValue(new Date('2024-02-15T00:00:00.000Z'));
			host.detectChanges();

			expect(dateInput.isFilterPillDefault()).toBe(false);
			expect(clearer(host)).not.toBeNull();

			dateInput.clear();
			host.detectChanges();

			expect(host.componentInstance.formControl.value).toEqual(new Date('2024-01-01T00:00:00.000Z'));
			expect(dateInput.isFilterPillDefault()).toBe(true);
			expect(clearer(host)).toBeNull();
		});

		it('should not warn about a selectable default value', () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

			createDefaultValueHost();

			expect(warn).not.toHaveBeenCalled();
			warn.mockRestore();
		});

		it('should warn in dev mode about a default value out of the min and max', () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
			const { host } = createDefaultValueHost();

			host.componentInstance.min.set(new Date('2024-06-01T00:00:00.000Z'));
			host.detectChanges();

			expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('`defaultValue` should be a valid date between `min` and `max`'));
			warn.mockRestore();
		});

		it('should not apply the default value when the control is reset to null', () => {
			const { host, dateInput } = createDefaultValueHost();

			host.componentInstance.formControl.setValue(null);
			host.detectChanges();

			expect(dateInput.selectedDate()).toBeNull();
			expect(dateInput.isFilterPillDefault()).toBe(false);
		});
	});

	describe('unparsable text', () => {
		function getInput<T>(host: ComponentFixture<T>): HTMLInputElement {
			return (host.nativeElement as HTMLElement).querySelector('[data-testid="lu-date-input"]') as HTMLInputElement;
		}

		function type<T>(host: ComponentFixture<T>, value: string): void {
			const input = getInput(host);
			input.value = value;
			input.dispatchEvent(new Event('input'));
			host.detectChanges();
		}

		function createSignalFormsHost(): ComponentFixture<SignalFormsHostComponent> {
			TestBed.configureTestingModule({
				imports: [SignalFormsHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});
			const host = TestBed.createComponent(SignalFormsHostComponent);
			host.detectChanges();
			return host;
		}

		it('should clear the value and report a date parse error to the signal forms field', () => {
			const host = createSignalFormsHost();
			const { date, dateForm } = host.componentInstance;

			type(host, 'not a date');

			expect(date()).toBeNull();
			expect(dateForm().errors()).toEqual([expect.objectContaining({ kind: 'date' })]);
		});

		it('should clear the parse error once a date is typed', () => {
			const host = createSignalFormsHost();
			const { date, dateForm } = host.componentInstance;

			type(host, 'not a date');
			type(host, '20/03/2024');

			expect(date()).toEqual(new Date(2024, 2, 20));
			expect(dateForm().errors()).toEqual([]);
		});

		it('should clear the parse error once the text is erased', () => {
			const host = createSignalFormsHost();
			const { date, dateForm } = host.componentInstance;

			type(host, 'not a date');
			type(host, '');

			expect(date()).toBeNull();
			expect(dateForm().errors()).toEqual([]);
		});

		it('should report a date error to a reactive form control', () => {
			TestBed.configureTestingModule({
				imports: [FormControlHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});
			const host = TestBed.createComponent(FormControlHostComponent);
			host.componentInstance.formControl = new FormControl<Date | null>(new Date(2024, 2, 15));
			host.detectChanges();

			type(host, 'not a date');

			expect(host.componentInstance.formControl.value).toBeNull();
			expect(host.componentInstance.formControl.hasError('date')).toBe(true);
		});

		it('should keep the typed text when the clear behavior restores the initial value', () => {
			TestBed.configureTestingModule({
				imports: [ResetBehaviorHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});
			const host = TestBed.createComponent(ResetBehaviorHostComponent);
			host.detectChanges();

			type(host, 'not a date');

			expect(host.componentInstance.value).toBeNull();
			expect(getInput(host).value).toBe('not a date');
		});
	});
});
