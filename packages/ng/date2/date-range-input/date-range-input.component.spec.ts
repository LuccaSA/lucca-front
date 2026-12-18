import { ChangeDetectionStrategy, Component, LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { addMonths, startOfDay } from 'date-fns';
import type { Mock } from 'vitest';
import { DateRange } from '../calendar2/date-range';
import { OpenDateRange } from '../calendar2/open-date-range';
import { getLocalizedDateFormat } from '../date-format';
import { DateRangeInputComponent } from './date-range-input.component';
import localeFr from '@angular/common/locales/fr';
import localeDe from '@angular/common/locales/de';
import { registerLocaleData } from '@angular/common';

registerLocaleData(localeFr, 'fr-FR');
registerLocaleData(localeDe, 'de');

@Component({
	template: `<lu-date-range-input [(ngModel)]="selected" (ngModelChange)="ngModelChangeCallback($event)" />`,
	imports: [FormsModule, ReactiveFormsModule, DateRangeInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class NgModelHostComponent {
	selected: DateRange | null = null;
	ngModelChangeCallback = (_value: unknown): void => {};
}

@Component({
	template: `<lu-date-range-input [formControl]="formControl" [min]="min" [max]="max" [placeholder]="placeholder" />`,
	imports: [FormsModule, ReactiveFormsModule, DateRangeInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class FormControlHostComponent {
	formControl = new FormControl<DateRange | null>(null);
	min: Date | null = null;
	max: Date | null = null;
	placeholder: string | undefined = undefined;
}

@Component({
	template: `<lu-date-range-input mode="month" [formControl]="formControl" />`,
	imports: [ReactiveFormsModule, DateRangeInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class MonthFormControlHostComponent {
	formControl = new FormControl<DateRange | null>(null);
}

@Component({
	template: `<lu-filter-pill label="Période"><lu-date-range-input [formControl]="formControl" /></lu-filter-pill>`,
	imports: [ReactiveFormsModule, DateRangeInputComponent, FilterPillComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class FilterPillHostComponent {
	formControl = new FormControl<DateRange | null>(null);
}

const defaultRange: DateRange = { start: new Date(2025, 0, 1), end: new Date(2025, 0, 31) };

@Component({
	template: `<lu-filter-pill label="Période"><lu-date-range-input [formControl]="formControl" [defaultValue]="defaultValue" /></lu-filter-pill>`,
	imports: [ReactiveFormsModule, DateRangeInputComponent, FilterPillComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DefaultValueFilterPillHostComponent {
	readonly defaultValue = { ...defaultRange };
	readonly formControl = new FormControl<DateRange | null>({ ...defaultRange });
}

@Component({
	template: `<form [formGroup]="form"><lu-date-range-input formControlName="range" /></form>`,
	imports: [ReactiveFormsModule, DateRangeInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class FormGroupHostComponent {
	form = new FormGroup({ range: new FormControl<DateRange | null>(null) });
}

describe('DateRangeInputComponent', () => {
	function typeInElement(value: string, input: HTMLInputElement, fixture: ComponentFixture<unknown>): void {
		input.value = value;
		input.dispatchEvent(new Event('input'));
		fixture.detectChanges();
	}

	function createFormControlHost(
		formControl: FormControl<DateRange | null>,
		min: Date | null = null,
		max: Date | null = null,
		placeholder: string | undefined = undefined,
	): ComponentFixture<FormControlHostComponent> {
		TestBed.configureTestingModule({
			imports: [FormControlHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(FormControlHostComponent);
		fixture.componentInstance.formControl = formControl;
		fixture.componentInstance.min = min;
		fixture.componentInstance.max = max;
		fixture.componentInstance.placeholder = placeholder;
		fixture.detectChanges();

		return fixture;
	}

	function getInput(fixture: ComponentFixture<unknown>, field: 'start' | 'end'): HTMLInputElement {
		return (fixture.nativeElement as HTMLElement).querySelector(`.mod-${field} > input`) as HTMLInputElement;
	}

	function createFilterPillHost(value: OpenDateRange | null = null): ComponentFixture<FilterPillHostComponent> {
		TestBed.configureTestingModule({
			imports: [FilterPillHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(FilterPillHostComponent);
		fixture.detectChanges();
		// The pill projects the input inside its popover, so it has to be opened for the
		// input to register itself and provide the pill content
		(fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.filterPill')!.click();
		fixture.detectChanges();
		// The public type still requires a start date, consumers have to cast an open range the same way
		fixture.componentInstance.formControl.setValue(value as DateRange | null);
		fixture.detectChanges();

		return fixture;
	}

	it('should name the start and end inputs in the locale of the app', () => {
		const fixture = createFormControlHost(new FormControl<DateRange | null>(null));

		const labelOf = (field: 'start' | 'end') => (fixture.nativeElement as HTMLElement).querySelector(`label[for="${getInput(fixture, field).id}"]`)?.textContent?.trim();

		expect(labelOf('start')).toBe('Date de début');
		expect(labelOf('end')).toBe('Date de fin');
	});

	it('should not called ngModelChange at init if null value', () => {
		const ngModelChangeCallback = vi.fn();

		TestBed.configureTestingModule({
			imports: [NgModelHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(NgModelHostComponent);
		fixture.componentInstance.selected = null;
		fixture.componentInstance.ngModelChangeCallback = ngModelChangeCallback;
		fixture.detectChanges();

		expect(ngModelChangeCallback).toHaveBeenCalledTimes(0);
	});

	it('should not called ngModelChange at init if there is a value', fakeAsync(() => {
		const ngModelChangeCallback = vi.fn();

		const today = new Date();

		const selected: DateRange = {
			start: today,
			end: addMonths(today, 1),
		};

		TestBed.configureTestingModule({
			imports: [NgModelHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(NgModelHostComponent);
		fixture.componentInstance.selected = selected;
		fixture.componentInstance.ngModelChangeCallback = ngModelChangeCallback;
		fixture.detectChanges();

		tick();
		expect(ngModelChangeCallback).toHaveBeenCalledTimes(0);
	}));

	it('should called ngModelChange when the user enter a date with a keyboard', () => {
		const ngModelChangeCallback = vi.fn();

		TestBed.configureTestingModule({
			imports: [NgModelHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(NgModelHostComponent);
		fixture.componentInstance.selected = null;
		fixture.componentInstance.ngModelChangeCallback = ngModelChangeCallback;
		fixture.detectChanges();

		const input = (fixture.nativeElement as HTMLElement).querySelector('.mod-start > input') as HTMLInputElement;
		expect(input).toBeTruthy();

		typeInElement('18/06/2025', input, fixture);

		expect(ngModelChangeCallback).toHaveBeenCalledTimes(1);
		expect(ngModelChangeCallback).toHaveBeenCalledWith({
			start: new Date(2025, 5, 18),
			scope: 'day',
		});
	});

	it('should not emit value at init if null value with reactive forms', fakeAsync(() => {
		const valueChanges = vi.fn();

		const formControl = new FormControl(null);
		formControl.valueChanges.subscribe((value) => {
			valueChanges(value);
		});

		TestBed.configureTestingModule({
			imports: [FormControlHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(FormControlHostComponent);
		fixture.componentInstance.formControl = formControl;
		fixture.detectChanges();

		tick();
		expect(valueChanges).toHaveBeenCalledTimes(0);
	}));

	it('should not emit value at init if there is a value with reactive forms', fakeAsync(() => {
		const valueChanges = vi.fn();

		const today = new Date();

		const selected: DateRange = {
			start: today,
			end: addMonths(today, 1),
		};

		const formControl = new FormControl(selected);
		formControl.valueChanges.subscribe((value) => {
			valueChanges(value);
		});

		TestBed.configureTestingModule({
			imports: [FormControlHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(FormControlHostComponent);
		fixture.componentInstance.formControl = formControl;
		fixture.detectChanges();

		tick();
		expect(valueChanges).toHaveBeenCalledTimes(0);
	}));

	it('should emit value when the user enter a date with a keyboard with reactive forms', () => {
		const valueChanges = vi.fn();

		const formControl = new FormControl(null);
		formControl.valueChanges.subscribe((value) => {
			valueChanges(value);
		});

		TestBed.configureTestingModule({
			imports: [FormControlHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(FormControlHostComponent);
		fixture.componentInstance.formControl = formControl;
		fixture.detectChanges();

		const input = (fixture.nativeElement as HTMLElement).querySelector('.mod-start > input') as HTMLInputElement;
		expect(input).toBeTruthy();

		typeInElement('18/06/2025', input, fixture);

		expect(valueChanges).toHaveBeenCalledTimes(1);
		expect(valueChanges).toHaveBeenCalledWith({
			start: new Date('2025-06-18T00:00:00.000Z'),
			scope: 'day',
		});
	});

	for (const { locale, start, end } of [
		{ locale: 'fr-FR', start: '06/2025', end: '09/2025' },
		{ locale: 'de', start: '6/2025', end: '9/2025' },
	]) {
		it(`should emit the month range when the user types months with a keyboard in month mode in ${locale}`, () => {
			TestBed.configureTestingModule({
				imports: [MonthFormControlHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: locale }],
			});

			const fixture = TestBed.createComponent(MonthFormControlHostComponent);
			fixture.detectChanges();

			typeInElement(start, getInput(fixture, 'start'), fixture);
			typeInElement(end, getInput(fixture, 'end'), fixture);

			expect(fixture.componentInstance.formControl.value).toEqual({
				start: new Date('2025-06-01T00:00:00.000Z'),
				end: new Date('2025-09-01T00:00:00.000Z'),
				scope: 'month',
			});
		});
	}

	it('should emit value when the user enters only the end date with a keyboard', () => {
		// Arrange
		const valueChanges = vi.fn();
		const formControl = new FormControl<DateRange | null>(null);
		formControl.valueChanges.subscribe((value) => valueChanges(value));
		const fixture = createFormControlHost(formControl);

		// Act
		typeInElement('20/06/2025', getInput(fixture, 'end'), fixture);

		// Assert
		expect(valueChanges).toHaveBeenCalledExactlyOnceWith({
			end: new Date(2025, 5, 20),
			scope: 'day',
		});
	});

	it('should emit the whole range once both dates are entered', () => {
		// Arrange
		const formControl = new FormControl<DateRange | null>(null);
		const fixture = createFormControlHost(formControl);

		// Act
		typeInElement('18/06/2025', getInput(fixture, 'start'), fixture);
		typeInElement('20/06/2025', getInput(fixture, 'end'), fixture);

		// Assert
		expect(formControl.value).toEqual({
			start: new Date(2025, 5, 18),
			end: new Date(2025, 5, 20),
			scope: 'day',
		});
		expect(formControl.errors).toBeNull();
	});

	it('should emit null when the user clears both dates', () => {
		// Arrange
		const formControl = new FormControl<DateRange | null>({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20) });
		const fixture = createFormControlHost(formControl);

		// Act
		typeInElement('', getInput(fixture, 'start'), fixture);
		typeInElement('', getInput(fixture, 'end'), fixture);

		// Assert
		expect(formControl.value).toBeNull();
	});

	it('should swap start and end on blur when the range is reversed', () => {
		// Arrange
		const formControl = new FormControl<DateRange | null>(null);
		const fixture = createFormControlHost(formControl);
		const startInput = getInput(fixture, 'start');

		// Act
		typeInElement('20/06/2025', getInput(fixture, 'end'), fixture);
		typeInElement('25/06/2025', startInput, fixture);
		startInput.dispatchEvent(new Event('blur'));
		fixture.detectChanges();

		// Assert
		expect(formControl.value).toEqual({
			start: new Date(2025, 5, 20),
			end: new Date(2025, 5, 25),
			scope: 'day',
		});
	});

	it('should report a date error when the start date is not parsable', () => {
		// Arrange
		const formControl = new FormControl<DateRange | null>(null);
		const fixture = createFormControlHost(formControl);

		// Act
		typeInElement('20/06/2025', getInput(fixture, 'end'), fixture);
		typeInElement('12', getInput(fixture, 'start'), fixture);

		// Assert
		expect(formControl.errors).toEqual({ date: true });
	});

	describe('min / max', () => {
		it('should disable calendar cells before min', () => {
			// Arrange
			const fixture = createFormControlHost(new FormControl<DateRange | null>(null), new Date(2025, 5, 10));
			const cmp = fixture.debugElement.query(By.directive(DateRangeInputComponent)).componentInstance as DateRangeInputComponent;

			// Assert
			expect(cmp.combinedGetCellInfo(new Date(2025, 5, 9), 'day').disabled).toBe(true);
			expect(cmp.combinedGetCellInfo(new Date(2025, 5, 10), 'day').disabled).toBe(false);
		});

		it('should disable calendar cells after max', () => {
			// Arrange
			const fixture = createFormControlHost(new FormControl<DateRange | null>(null), null, new Date(2025, 5, 20));
			const cmp = fixture.debugElement.query(By.directive(DateRangeInputComponent)).componentInstance as DateRangeInputComponent;

			// Assert
			expect(cmp.combinedGetCellInfo(new Date(2025, 5, 21), 'day').disabled).toBe(true);
			expect(cmp.combinedGetCellInfo(new Date(2025, 5, 20), 'day').disabled).toBe(false);
		});
	});

	describe('disabled state', () => {
		it('should disable both inputs and the calendar toggle when the control is disabled', async () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null);
			formControl.disable();

			// Act
			const fixture = createFormControlHost(formControl);
			await fixture.whenStable();

			// Assert
			expect(getInput(fixture, 'start').disabled).toBe(true);
			expect(getInput(fixture, 'end').disabled).toBe(true);
			expect(((fixture.nativeElement as HTMLElement).querySelector('.textField-input-affix-toggle') as HTMLButtonElement).disabled).toBe(true);
		});

		it('should enable both inputs back when the control is enabled', async () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null);
			formControl.disable();
			const fixture = createFormControlHost(formControl);
			await fixture.whenStable();

			// Act
			formControl.enable();
			await fixture.whenStable();

			// Assert
			expect(getInput(fixture, 'start').disabled).toBe(false);
			expect(getInput(fixture, 'end').disabled).toBe(false);
		});
	});

	describe('placeholder', () => {
		it('should set the custom placeholder on both native inputs', () => {
			// Arrange
			const fixture = createFormControlHost(new FormControl<DateRange | null>(null), null, null, 'jj-mm-aaaa');

			// Assert
			expect(getInput(fixture, 'start').placeholder).toBe('jj-mm-aaaa');
			expect(getInput(fixture, 'end').placeholder).toBe('jj-mm-aaaa');
		});

		it('should fall back to the localized date format on both native inputs when no placeholder is set', () => {
			// Arrange
			const fixture = createFormControlHost(new FormControl<DateRange | null>(null));
			const expectedPlaceholder = getLocalizedDateFormat('fr-FR', 'day');

			// Assert
			expect(getInput(fixture, 'start').placeholder).toBe(expectedPlaceholder);
			expect(getInput(fixture, 'end').placeholder).toBe(expectedPlaceholder);
		});
	});

	it('should anchor the calendar on the end bound when the written range has no start', () => {
		const formControl = new FormControl<DateRange | null>(null);

		TestBed.configureTestingModule({
			imports: [FormControlHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(FormControlHostComponent);
		fixture.componentInstance.formControl = formControl;
		fixture.detectChanges();

		const end = new Date(2025, 11, 31);
		// The component itself emits such a range when only the end field is filled
		formControl.setValue({ start: null, end } as unknown as DateRange);
		fixture.detectChanges();

		const dateRangeInput = fixture.debugElement.query(By.directive(DateRangeInputComponent)).componentInstance as DateRangeInputComponent;

		expect(dateRangeInput['currentDate']()).toEqual(startOfDay(end));
	});

	describe('range open on one of its bounds', () => {
		const noopPopover = { close: () => {} } as PopoverDirective;

		function getComponent(fixture: ComponentFixture<unknown>): DateRangeInputComponent {
			return fixture.debugElement.query(By.directive(DateRangeInputComponent)).componentInstance as DateRangeInputComponent;
		}

		// The validator is left untouched by this feature: a range still has to carry a start date
		// to be valid. Filter pills don't read the control's validity, so an "until" filter works
		// all the same
		it('should still report a date error when the range has no start date', () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null);
			const fixture = createFormControlHost(formControl);

			// Act
			typeInElement('20/06/2025', getInput(fixture, 'end'), fixture);

			// Assert
			expect(formControl.errors).toEqual({ date: true });
		});

		it('should keep the control valid when only the start date is filled', () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null);
			const fixture = createFormControlHost(formControl);

			// Act
			typeInElement('18/06/2025', getInput(fixture, 'start'), fixture);

			// Assert
			expect(formControl.errors).toBeNull();
		});

		it('should fill the end bound when a date is picked while the end field is edited', () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null);
			const fixture = createFormControlHost(formControl);
			const cmp = getComponent(fixture);
			cmp.editedField.set(1);

			// Act
			cmp.dateClicked(new Date(2025, 5, 20), noopPopover);

			// Assert
			expect(formControl.value).toEqual({ end: new Date(2025, 5, 20), scope: 'day' });
		});

		it('should move on to the start field once the end bound has been picked', () => {
			// Arrange
			const fixture = createFormControlHost(new FormControl<DateRange | null>(null));
			const cmp = getComponent(fixture);
			cmp.editedField.set(1);

			// Act
			cmp.dateClicked(new Date(2025, 5, 20), noopPopover);

			// Assert
			expect(cmp.editedField()).toBe(0);
			expect(cmp.highlightedField()).toBe(0);
		});

		it('should complete the range when a start date is picked on an end-only range', () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null);
			const fixture = createFormControlHost(formControl);
			const cmp = getComponent(fixture);
			cmp.editedField.set(1);
			cmp.dateClicked(new Date(2025, 5, 20), noopPopover);

			// Act
			cmp.dateClicked(new Date(2025, 5, 18), noopPopover);

			// Assert
			expect(formControl.value).toEqual({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20), scope: 'day' });
		});

		it('should invert the bounds when the start date picked on an end-only range is after the end date', () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null);
			const fixture = createFormControlHost(formControl);
			const cmp = getComponent(fixture);
			cmp.editedField.set(1);
			cmp.dateClicked(new Date(2025, 5, 20), noopPopover);

			// Act
			cmp.dateClicked(new Date(2025, 5, 25), noopPopover);

			// Assert
			expect(formControl.value).toEqual({ start: new Date(2025, 5, 20), end: new Date(2025, 5, 25), scope: 'day' });
		});

		it('should close the calendar once the start date is picked on an end-only range', () => {
			// Arrange
			const fixture = createFormControlHost(new FormControl<DateRange | null>(null));
			const cmp = getComponent(fixture);
			const popover = { close: vi.fn() } as unknown as PopoverDirective;
			cmp.editedField.set(1);
			cmp.dateClicked(new Date(2025, 5, 20), popover);

			// Act
			cmp.dateClicked(new Date(2025, 5, 25), popover);

			// Assert
			expect(popover.close).toHaveBeenCalledTimes(1);
			expect(cmp.editedField()).toBe(-1);
		});

		it('should not swap bounds on blur when the range has a single one', () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null);
			const fixture = createFormControlHost(formControl);
			const endInput = getInput(fixture, 'end');

			// Act
			typeInElement('20/06/2025', endInput, fixture);
			endInput.dispatchEvent(new Event('blur'));
			fixture.detectChanges();

			// Assert
			expect(formControl.value).toEqual({ end: new Date(2025, 5, 20), scope: 'day' });
		});
	});

	describe('touched state', () => {
		// The calendar is rendered in the overlay container, outside of the fixture
		function getDayButton(): HTMLButtonElement {
			return document.querySelector('.calendar-table-body-row-cell-action:not([aria-disabled])') as HTMLButtonElement;
		}

		it('should mark the control as touched when the focus leaves the inputs', () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null, Validators.required);
			const fixture = createFormControlHost(formControl);
			const startInput = getInput(fixture, 'start');

			// Act
			startInput.focus();
			startInput.blur();
			fixture.detectChanges();

			// Assert
			expect(formControl.touched).toBe(true);
		});

		it('should not mark the control as touched when the focus moves from the start input to the end input', () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null, Validators.required);
			const fixture = createFormControlHost(formControl);

			// Act
			getInput(fixture, 'start').focus();
			getInput(fixture, 'end').focus();
			fixture.detectChanges();

			// Assert
			expect(formControl.touched).toBe(false);
		});

		it('should not mark the control as touched when the focus moves from the input to the calendar', () => {
			// Arrange
			const formControl = new FormControl<DateRange | null>(null, Validators.required);
			const fixture = createFormControlHost(formControl);
			const startInput = getInput(fixture, 'start');
			startInput.focus();
			startInput.click();
			fixture.detectChanges();

			// Act
			getDayButton().focus();
			fixture.detectChanges();

			// Assert
			expect(formControl.touched).toBe(false);
		});

		describe('while the calendar is open', () => {
			let outsideField: HTMLInputElement;

			beforeEach(() => {
				outsideField = document.createElement('input');
				document.body.appendChild(outsideField);
			});

			afterEach(() => outsideField.remove());

			function openCalendar(fixture: ComponentFixture<unknown>): HTMLInputElement {
				const startInput = getInput(fixture, 'start');
				startInput.focus();
				startInput.click();
				fixture.detectChanges();
				return startInput;
			}

			it('should mark the control as touched when the focus leaves the inputs with the keyboard', () => {
				// Arrange
				const formControl = new FormControl<DateRange | null>(null, Validators.required);
				const fixture = createFormControlHost(formControl);
				const startInput = openCalendar(fixture);

				// Act
				startInput.dispatchEvent(new FocusEvent('blur', { relatedTarget: outsideField }));
				fixture.detectChanges();

				// Assert
				expect(formControl.touched).toBe(true);
			});

			it('should not mark the control as touched when the newly focused element is unknown', () => {
				// Arrange
				const formControl = new FormControl<DateRange | null>(null, Validators.required);
				const fixture = createFormControlHost(formControl);
				const startInput = openCalendar(fixture);

				// Act
				// Safari does not focus clicked buttons, so clicking a day blurs the input without related target
				startInput.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
				fixture.detectChanges();

				// Assert
				expect(formControl.touched).toBe(false);
			});

			it('should mark the control as touched when the calendar closes, even though the focus is given back to an input', () => {
				// Arrange
				const formControl = new FormControl<DateRange | null>(null, Validators.required);
				const fixture = createFormControlHost(formControl);
				const startInput = openCalendar(fixture);
				// An outside click on an element that does not take the focus blurs the input without related target
				startInput.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
				fixture.detectChanges();

				// Act
				fixture.debugElement.query(By.directive(PopoverDirective)).injector.get(PopoverDirective).close();
				fixture.detectChanges();

				// Assert
				expect(startInput).toBe(document.activeElement);
				expect(formControl.touched).toBe(true);
			});
		});
	});

	describe('opening a filter pill with a single date selected', () => {
		// The pill popover is rendered in the overlay container, outside of the fixture
		function getPillInput(field: 'start' | 'end'): HTMLInputElement {
			return document.querySelector(`.mod-${field} > input`) as HTMLInputElement;
		}

		it('should initially focus the end field when only the start date is selected', () => {
			// Arrange
			createFilterPillHost({ start: new Date(2025, 5, 18), scope: 'day' });

			// Assert
			expect(getPillInput('end').hasAttribute('cdkFocusInitial')).toBe(true);
			expect(getPillInput('start').hasAttribute('cdkFocusInitial')).toBe(false);
		});

		it('should initially focus the start field when only the end date is selected', () => {
			// Arrange
			createFilterPillHost({ end: new Date(2025, 5, 20), scope: 'day' });

			// Assert
			expect(getPillInput('start').hasAttribute('cdkFocusInitial')).toBe(true);
			expect(getPillInput('end').hasAttribute('cdkFocusInitial')).toBe(false);
		});

		it('should not force the initial focus when the range is complete', () => {
			// Arrange
			createFilterPillHost({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20), scope: 'day' });

			// Assert
			expect(getPillInput('start').hasAttribute('cdkFocusInitial')).toBe(false);
			expect(getPillInput('end').hasAttribute('cdkFocusInitial')).toBe(false);
		});
	});

	describe('opening the calendar outside of a filter pill', () => {
		it('should not force the initial focus when a single date is selected', () => {
			// Arrange
			const fixture = createFormControlHost(new FormControl<DateRange | null>({ start: new Date(2025, 5, 18), scope: 'day' }));

			// Assert
			expect(getInput(fixture, 'end').hasAttribute('cdkFocusInitial')).toBe(false);
		});
	});

	describe('filter pill display', () => {
		function getPillValue(fixture: ComponentFixture<unknown>): string {
			return (fixture.nativeElement as HTMLElement).querySelector('.filterPill-value')!.textContent!.replace(/\s+/g, ' ').trim();
		}

		it('should display both dates when the range is complete', () => {
			const fixture = createFilterPillHost({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20) });

			expect(getPillValue(fixture)).toContain('18/06/2025');
			expect(getPillValue(fixture)).toContain('20/06/2025');
		});

		it('should display "à partir du" when the range only has a start date', () => {
			const fixture = createFilterPillHost({ start: new Date(2025, 5, 18) });

			expect(getPillValue(fixture)).toBe('à partir du 18/06/2025');
		});

		it('should display "jusqu’au" when the range only has an end date', () => {
			const fixture = createFilterPillHost({ end: new Date(2025, 5, 20) });

			expect(getPillValue(fixture)).toBe('jusqu’au 20/06/2025');
		});
	});

	describe('defaultValue in a filter pill', () => {
		function createDefaultValueHost(): { fixture: ComponentFixture<DefaultValueFilterPillHostComponent>; pill: FilterPillComponent; pillButton: HTMLElement } {
			TestBed.configureTestingModule({
				imports: [DefaultValueFilterPillHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});
			const fixture = TestBed.createComponent(DefaultValueFilterPillHostComponent);
			fixture.detectChanges();
			return {
				fixture,
				pill: fixture.debugElement.query(By.directive(FilterPillComponent)).componentInstance as FilterPillComponent,
				pillButton: (fixture.nativeElement as HTMLElement).querySelector('.filterPill') as HTMLElement,
			};
		}

		it('should display the pill as neutral while it holds its default value', () => {
			const { fixture, pillButton } = createDefaultValueHost();

			expect(pillButton.classList).toContain('is-default');
			expect((fixture.nativeElement as HTMLElement).querySelector('lu-clear')).toBeNull();
		});

		it('should restore the default value when clearing the pill', () => {
			const { fixture, pill, pillButton } = createDefaultValueHost();
			fixture.componentInstance.formControl.setValue({ start: new Date(2025, 5, 1), end: new Date(2025, 5, 30) });
			fixture.detectChanges();

			expect(pillButton.classList).not.toContain('is-default');

			pill.clear();
			fixture.detectChanges();

			expect(fixture.componentInstance.formControl.value).toEqual(defaultRange);
			expect(pillButton.classList).toContain('is-default');
		});
	});

	describe('inside a form group', () => {
		afterEach(() => {
			vi.restoreAllMocks();
		});

		it('should not warn about its inner inputs registering with the parent form', () => {
			// Arrange
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
			TestBed.configureTestingModule({
				imports: [FormGroupHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});

			// Act
			const fixture = TestBed.createComponent(FormGroupHostComponent);
			fixture.detectChanges();

			// Assert
			expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('NG01354'));
		});
	});

	describe('Escape', () => {
		let pageListener: Mock<(event: Event) => void>;

		beforeEach(() => {
			pageListener = vi.fn();
			document.addEventListener('keydown', pageListener);
		});

		afterEach(() => document.removeEventListener('keydown', pageListener));

		function pressEscape(input: HTMLInputElement, fixture: ComponentFixture<unknown>): void {
			input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
			fixture.detectChanges();
		}

		function getPopover(fixture: ComponentFixture<unknown>): PopoverDirective {
			return fixture.debugElement.query(By.directive(PopoverDirective)).injector.get(PopoverDirective);
		}

		it.each(['start', 'end'] as const)('should close the calendar without letting Escape reach the page, so a dialog around the field stays open (%s input)', (field) => {
			// Arrange
			const fixture = createFormControlHost(new FormControl<DateRange | null>(null));
			const input = getInput(fixture, field);
			input.focus();
			input.click();
			fixture.detectChanges();

			// Act
			pressEscape(input, fixture);

			// Assert
			expect(getPopover(fixture).opened()).toBe(false);
			expect(pageListener).not.toHaveBeenCalled();
		});

		it('should let Escape reach the page when the calendar is closed, so a dialog around the field can close', () => {
			// Arrange
			const fixture = createFormControlHost(new FormControl<DateRange | null>(null));
			const input = getInput(fixture, 'start');
			input.focus();

			// Act
			pressEscape(input, fixture);

			// Assert
			expect(pageListener).toHaveBeenCalledOnce();
		});
	});
});
