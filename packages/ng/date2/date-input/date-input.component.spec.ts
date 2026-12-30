import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { addDays } from 'date-fns';
import type { Mock } from 'vitest';
import { CalendarMode } from '../calendar2/calendar-mode';
import { DATE_FORMAT, DateFormat } from '../date2.type';
import { DateInputComponent } from './date-input.component';

registerLocaleData(localeFr, 'fr-FR');

@Component({
	template: `<lu-date-input [formControl]="formControl" [min]="min" [max]="max" [mode]="mode" [format]="format" [humanized]="humanized" />`,
	imports: [FormsModule, ReactiveFormsModule, DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
	formControl = new FormControl<Date | null>(null);
	min: Date | null = null;
	max: Date | null = null;
	mode: CalendarMode = 'day';
	format: DateFormat = DATE_FORMAT.DATE;
	humanized = false;
}

@Component({
	template: `<lu-date-input [formControl]="formControl" mode="week" [min]="min" />`,
	imports: [FormsModule, ReactiveFormsModule, DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class WeekHostComponent {
	formControl = new FormControl<Date | null>(null);
	min: Date | null = null;
}

@Component({
	template: `<lu-date-input [formControl]="formControl" [mode]="mode()" [calendarMode]="calendarMode()" />`,
	imports: [ReactiveFormsModule, DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class CalendarModeHostComponent {
	readonly formControl = new FormControl<Date | null>(null);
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
	template: `<lu-date-input [formControl]="formControl" [defaultValue]="defaultValue" [min]="min()" clearable />`,
	imports: [ReactiveFormsModule, DateInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DefaultValueHostComponent {
	readonly defaultValue = new Date('2024-01-01T00:00:00.000Z');
	readonly min = signal<Date | null>(null);
	readonly formControl = new FormControl<Date | null>(new Date('2024-01-01T00:00:00.000Z'));
}

describe('DateInputComponent', () => {
	let fixture: ComponentFixture<HostComponent>;

	function createHost(
		formControl: FormControl<Date | null> | FormControl<Date | string | null>,
		min: Date | null = null,
		max: Date | null = null,
		options: { mode?: CalendarMode; format?: DateFormat; humanized?: boolean } = {},
	): HTMLInputElement {
		TestBed.configureTestingModule({
			imports: [HostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		fixture = TestBed.createComponent(HostComponent);
		fixture.componentInstance.formControl = formControl as FormControl<Date | null>;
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
		const valueChanges = vi.fn();

		const formControl = new FormControl(new Date('2024-01-01T00:00:00.000Z'));
		formControl.valueChanges.subscribe((value) => {
			valueChanges(value);
		});

		const input = createHost(formControl);
		expect(input).toBeTruthy();

		typeInElement('', input);

		expect(formControl.value).toBeNull();
	});

	it('should emit the parsed date when user enters a valid date', () => {
		// Arrange
		const valueChanges = vi.fn();
		const formControl = new FormControl<Date | null>(null);
		formControl.valueChanges.subscribe((value) => valueChanges(value));
		const input = createHost(formControl);

		// Act
		typeInElement('15/03/2024', input);

		// Assert
		expect(formControl.value).toEqual(new Date(2024, 2, 15));
		expect(formControl.errors).toBeNull();
		expect(valueChanges).toHaveBeenCalledTimes(1);
	});

	it('should emit an ISO string when format is dateISO', () => {
		// Arrange
		const formControl = new FormControl<Date | string | null>(null);
		const input = createHost(formControl, null, null, { format: DATE_FORMAT.DATE_ISO });

		// Act
		typeInElement('15/03/2024', input);

		// Assert
		expect(formControl.value).toBe('2024-03-15');
	});

	it('should emit error when user enter a invalid date', () => {
		const valueChanges = vi.fn();

		const formControl = new FormControl(new Date('2024-01-01T00:00:00.000Z'));
		formControl.valueChanges.subscribe((value) => {
			valueChanges(value);
		});

		const input = createHost(formControl);
		expect(input).toBeTruthy();

		typeInElement('12', input);

		expect(valueChanges).toHaveBeenCalledTimes(1);
		expect(formControl.errors).toEqual({ date: true });
	});

	it('should not emit value at init if null value', fakeAsync(() => {
		const valueChanges = vi.fn();

		const formControl = new FormControl(null);
		formControl.valueChanges.subscribe((value) => {
			valueChanges(value);
		});

		createHost(formControl);

		tick();
		expect(valueChanges).toHaveBeenCalledTimes(0);
	}));

	it('should not emit value at init if there is a value', fakeAsync(() => {
		const valueChanges = vi.fn();

		const formControl = new FormControl(new Date('2024-01-01T00:00:00.000Z'));
		formControl.valueChanges.subscribe((value) => {
			valueChanges(value);
		});

		createHost(formControl);

		tick();
		expect(valueChanges).toHaveBeenCalledTimes(0);
	}));

	describe('week mode', () => {
		let weekFixture: ComponentFixture<WeekHostComponent>;

		function createWeekHost(formControl: FormControl<Date | null>, min: Date | null = null): HTMLInputElement {
			TestBed.configureTestingModule({
				imports: [WeekHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});

			weekFixture = TestBed.createComponent(WeekHostComponent);
			weekFixture.componentInstance.formControl = formControl;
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
			const formControl = new FormControl<Date | null>(null);
			const input = createWeekHost(formControl);

			// Week 30 2026 => Should be July, Thursday 23rd 2026
			typeInWeekElement('30 2026', input);

			expect(formControl.value).toEqual(new Date(2026, 6, 23));
		});

		it('should flag min error when the start of the selected week is before min', () => {
			// Value is Wednesday, min is the same Wednesday: the emitted value (Monday) would be before min
			const formControl = new FormControl<Date | null>(new Date(2024, 9, 16));
			createWeekHost(formControl, new Date(2024, 9, 16));

			expect(formControl.errors).toEqual({ min: true });
		});

		it('should accept a week whose start is after min', () => {
			const formControl = new FormControl<Date | null>(new Date(2024, 9, 16));
			createWeekHost(formControl, new Date(2024, 9, 14));

			expect(formControl.errors).toBeNull();
		});
	});

	describe('granularity', () => {
		it('should use a month/year placeholder and parse a month in month mode', () => {
			// Arrange
			const formControl = new FormControl<Date | null>(null);
			const input = createHost(formControl, null, null, { mode: 'month' });

			// Assert
			expect(input.getAttribute('placeholder')).toBe('MM/AAAA');

			// Act
			typeInElement('03/2024', input);

			// Assert
			expect(formControl.errors).toBeNull();
			expect(formControl.value?.getFullYear()).toBe(2024);
			expect(formControl.value?.getMonth()).toBe(2);
		});

		it('should use a year placeholder and parse a year in year mode', () => {
			// Arrange
			const formControl = new FormControl<Date | null>(null);
			const input = createHost(formControl, null, null, { mode: 'year' });

			// Assert
			expect(input.getAttribute('placeholder')).toBe('AAAA');

			// Act
			typeInElement('2024', input);

			// Assert
			expect(formControl.errors).toBeNull();
			expect(formControl.value?.getFullYear()).toBe(2024);
		});

		it('should compare min against the whole month in month mode', () => {
			// Arrange
			const formControl = new FormControl<Date | null>(null);
			const input = createHost(formControl, new Date('2024-03-15T00:00:00'), null, { mode: 'month' });

			// Act: same month as min, but an earlier day
			typeInElement('03/2024', input);

			// Assert
			expect(formControl.errors).toBeNull();

			// Act: previous month
			typeInElement('02/2024', input);

			// Assert
			expect(formControl.errors).toEqual({ min: true });
		});
	});

	describe('disabled state', () => {
		it('should disable the input when the control is disabled', () => {
			// Arrange
			const formControl = new FormControl<Date | null>(null);
			formControl.disable();

			// Act
			const input = createHost(formControl);

			// Assert
			expect(input.disabled).toBe(true);
		});

		it('should enable the input back when the control is enabled', () => {
			// Arrange
			const formControl = new FormControl<Date | null>(null);
			formControl.disable();
			const input = createHost(formControl);

			// Act
			formControl.enable();
			fixture.detectChanges();

			// Assert
			expect(input.disabled).toBe(false);
		});

		it('should disable the calendar toggle button when the control is disabled', () => {
			// Arrange
			const formControl = new FormControl<Date | null>(null);
			formControl.disable();

			// Act
			createHost(formControl);
			const toggle = (fixture.nativeElement as HTMLElement).querySelector('.textField-input-affix-toggle') as HTMLButtonElement;

			// Assert
			expect(toggle.disabled).toBe(true);
		});
	});

	it('should accept the min date itself even when min carries a time of day', () => {
		const formControl = new FormControl<Date | null>(null);
		const input = createHost(formControl, new Date('2024-01-01T14:00:00'));

		typeInElement('01/01/2024', input);

		expect(formControl.errors).toBeNull();
	});

	it('should reject a date before the min day', () => {
		const formControl = new FormControl<Date | null>(null);
		const input = createHost(formControl, new Date('2024-01-01T14:00:00'));

		typeInElement('31/12/2023', input);

		expect(formControl.errors).toEqual({ min: true });
	});

	it('should accept the max date itself even when the value carries a time of day', () => {
		const formControl = new FormControl<Date | null>(new Date('2024-01-31T18:00:00'));
		createHost(formControl, null, new Date('2024-01-31T00:00:00'));

		expect(formControl.errors).toBeNull();
	});

	it('should reject a date after the max day', () => {
		const formControl = new FormControl<Date | null>(null);
		const input = createHost(formControl, null, new Date('2024-01-31T00:00:00'));

		typeInElement('01/02/2024', input);

		expect(formControl.errors).toEqual({ max: true });
	});
	describe('humanized', () => {
		const numericFormat = (date: Date) => new Intl.DateTimeFormat('fr-FR').format(date);

		it('should display the natural language value when the input is not focused', () => {
			const today = new Date();

			const input = createHost(new FormControl(today), null, null, { humanized: true });

			expect(input.value).toBe('Aujourd\u2019hui');
		});

		it('should display the numeric value while the input is focused', () => {
			const today = new Date();
			const input = createHost(new FormControl(today), null, null, { humanized: true });

			input.dispatchEvent(new Event('focus'));
			fixture.detectChanges();

			expect(input.value).toBe(numericFormat(today));
		});

		it('should display the natural language value back on blur', () => {
			const tomorrow = addDays(new Date(), 1);
			const input = createHost(new FormControl(tomorrow), null, null, { humanized: true });

			input.dispatchEvent(new Event('focus'));
			fixture.detectChanges();
			input.dispatchEvent(new Event('blur'));
			fixture.detectChanges();

			expect(input.value).toBe('Demain');
		});

		it('should keep the numeric value for a date that has no natural language equivalent', () => {
			const inThreeDays = addDays(new Date(), 3);

			const input = createHost(new FormControl(inThreeDays), null, null, { humanized: true });

			expect(input.value).toBe(numericFormat(inThreeDays));
		});

		it('should display the short month name in month mode', () => {
			const input = createHost(new FormControl(new Date(2026, 2, 15)), null, null, { humanized: true, mode: 'month' });

			expect(input.value).toBe('Mars 2026');
		});

		it('should keep the numeric value when the option is off', () => {
			const today = new Date();

			const input = createHost(new FormControl(today));

			expect(input.value).toBe(numericFormat(today));
		});

		it('should stay valid while displaying a natural language value', () => {
			const formControl = new FormControl(new Date());

			createHost(formControl, null, null, { humanized: true });

			expect(formControl.valid).toBe(true);
		});
	});

	describe('touched state', () => {
		function openCalendar(input: HTMLInputElement): void {
			input.focus();
			input.click();
			fixture.detectChanges();
		}

		// The calendar is rendered in the overlay container, outside of the fixture
		function getDayButton(): HTMLButtonElement {
			return document.querySelector('.calendar-table-body-row-cell-action:not([aria-disabled])') as HTMLButtonElement;
		}

		it('should mark the control as touched when the focus leaves the input', () => {
			const formControl = new FormControl<Date | null>(null, Validators.required);
			const input = createHost(formControl);

			input.focus();
			input.blur();
			fixture.detectChanges();

			expect(formControl.touched).toBe(true);
		});

		it('should not mark the control as touched when the focus moves from the input to the calendar', () => {
			const formControl = new FormControl<Date | null>(null, Validators.required);
			const input = createHost(formControl);
			openCalendar(input);

			getDayButton().focus();
			fixture.detectChanges();

			expect(formControl.touched).toBe(false);
		});

		it('should mark the control as touched with the picked date once the calendar closes', () => {
			const formControl = new FormControl<Date | null>(null, Validators.required);
			const input = createHost(formControl);
			openCalendar(input);
			const dayButton = getDayButton();
			dayButton.focus();
			fixture.detectChanges();
			dayButton.click();
			fixture.detectChanges();

			expect(formControl.touched).toBe(true);
			expect(formControl.valid).toBe(true);
		});

		it('should mark the control as touched when the calendar closes without the focus going back to the input', () => {
			const formControl = new FormControl<Date | null>(null, Validators.required);
			const input = createHost(formControl);
			openCalendar(input);
			getDayButton().focus();
			fixture.detectChanges();

			fixture.debugElement.query(By.directive(PopoverDirective)).injector.get(PopoverDirective).close();
			fixture.detectChanges();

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
				const input = createHost(formControl);
				openCalendar(input);

				input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outsideField }));
				fixture.detectChanges();

				expect(formControl.touched).toBe(true);
			});

			it('should not mark the control as touched when the newly focused element is unknown', () => {
				const formControl = new FormControl<Date | null>(null, Validators.required);
				const input = createHost(formControl);
				openCalendar(input);

				// Safari does not focus clicked buttons, so clicking a day blurs the input without related target
				input.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
				fixture.detectChanges();

				expect(formControl.touched).toBe(false);
			});

			it('should update a blur-updated control when the focus leaves the input with the keyboard', () => {
				const formControl = new FormControl<Date | null>(null, { updateOn: 'blur' });
				const input = createHost(formControl);
				openCalendar(input);
				typeInElement('15/01/2024', input);

				input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outsideField }));
				fixture.detectChanges();

				expect(formControl.value).toEqual(new Date(2024, 0, 15));
			});
		});
	});

	// The value must not wait for a change detection: without zone.js, the next one can come after the blur
	describe('before any change detection', () => {
		function typeWithoutChangeDetection(value: string, input: HTMLInputElement): void {
			input.focus();
			input.value = value;
			input.dispatchEvent(new Event('input'));
		}

		it('should emit the typed date when the focus leaves the input right away', () => {
			const formControl = new FormControl<Date | string | null>(null);
			const input = createHost(formControl, null, null, { mode: 'month', format: DATE_FORMAT.DATE_ISO });

			typeWithoutChangeDetection('07/2026', input);
			input.blur();

			expect(formControl.value).toBe('2026-07-01');
		});

		it('should emit null when the field is cleared', () => {
			const formControl = new FormControl<Date | null>(new Date(2024, 0, 1));
			const input = createHost(formControl);

			typeWithoutChangeDetection('', input);

			expect(formControl.value).toBeNull();
		});

		it('should update a blur-updated control when the focus leaves the input right away', () => {
			const formControl = new FormControl<Date | null>(null, { updateOn: 'blur' });
			const input = createHost(formControl);

			typeWithoutChangeDetection('15/03/2024', input);
			input.blur();

			expect(formControl.value).toEqual(new Date(2024, 2, 15));
		});

		it('should emit the date picked in the calendar', () => {
			const formControl = new FormControl<Date | null>(null);
			const input = createHost(formControl);
			input.click();
			fixture.detectChanges();
			const dayButton = document.querySelector('.calendar-table-body-row-cell-action:not([aria-disabled])') as HTMLButtonElement;

			dayButton.click();

			expect(formControl.value).toBeInstanceOf(Date);
		});

		it('should leave the focus where the user moved it when a date typed with the calendar open is left right away', async () => {
			const outsideField = document.createElement('input');
			document.body.appendChild(outsideField);
			const input = createHost(new FormControl<Date | null>(null));
			input.focus();
			input.click();
			fixture.detectChanges();

			typeWithoutChangeDetection('15/03/2024', input);
			outsideField.focus();
			fixture.detectChanges();
			await fixture.whenStable();

			expect(document.activeElement).toBe(outsideField);
			outsideField.remove();
		});
	});

	describe('Escape', () => {
		let pageListener: Mock<(event: Event) => void>;

		beforeEach(() => {
			pageListener = vi.fn();
			document.addEventListener('keydown', pageListener);
		});

		afterEach(() => document.removeEventListener('keydown', pageListener));

		function pressEscape(input: HTMLInputElement): void {
			input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
			fixture.detectChanges();
		}

		function getPopover(): PopoverDirective {
			return fixture.debugElement.query(By.directive(PopoverDirective)).injector.get(PopoverDirective);
		}

		it('should close the calendar without letting Escape reach the page, so a dialog around the field stays open', () => {
			// Arrange
			const input = createHost(new FormControl<Date | null>(null));
			input.focus();
			input.click();
			fixture.detectChanges();

			// Act
			pressEscape(input);

			// Assert
			expect(getPopover().opened()).toBe(false);
			expect(pageListener).not.toHaveBeenCalled();
		});

		it('should let Escape reach the page when the calendar is closed, so a dialog around the field can close', () => {
			// Arrange
			const input = createHost(new FormControl<Date | null>(null));
			input.focus();

			// Act
			pressEscape(input);

			// Assert
			expect(pageListener).toHaveBeenCalledOnce();
		});
	});

	describe('day reachable by Tab', () => {
		function openCalendar(input: HTMLInputElement): void {
			input.focus();
			input.click();
			fixture.detectChanges();
		}

		function closeCalendar(): void {
			fixture.debugElement.query(By.directive(PopoverDirective)).injector.get(PopoverDirective).close();
			fixture.detectChanges();
		}

		// The calendar is rendered in the overlay container, outside of the fixture
		function getTabbableCell(): HTMLButtonElement | null {
			return document.querySelector('.calendar-table-body-row-cell-action[tabindex="0"]');
		}

		it('should give the Tab to the written day when a value is written after the calendar was opened', () => {
			// Arrange
			const formControl = new FormControl<Date | null>(new Date(2026, 9, 20));
			const input = createHost(formControl);
			openCalendar(input);
			closeCalendar();

			// Act
			formControl.setValue(new Date(2026, 1, 10));
			fixture.detectChanges();
			openCalendar(input);

			// Assert
			expect(getTabbableCell()?.textContent).toContain('10');
		});

		it('should give the Tab to the first month after min when zooming in on a year', () => {
			// Arrange
			const input = createHost(new FormControl<Date | null>(new Date(2026, 11, 1)), new Date(2026, 10, 20));
			openCalendar(input);
			const dateInput = fixture.debugElement.query(By.directive(DateInputComponent)).componentInstance as DateInputComponent & { changeCalendarMode(calendarMode: CalendarMode | null): void };
			dateInput.changeCalendarMode('year');
			fixture.detectChanges();
			const year2026 = [...document.querySelectorAll<HTMLButtonElement>('[luCalendar2Mode="year"]')].find((button) => button.textContent?.includes('2026'));

			// Act
			year2026?.click();
			fixture.detectChanges();

			// Assert
			const tabbableCell = getTabbableCell();
			expect(tabbableCell?.getAttribute('lucalendar2mode')).toBe('month');
			expect(tabbableCell?.disabled).toBe(false);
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
});
