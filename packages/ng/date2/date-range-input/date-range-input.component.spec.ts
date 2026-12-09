import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { addMonths, startOfDay } from 'date-fns';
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
	template: `<lu-date-range-input [value]="selected" (valueChange)="valueChangeCallback($event)" />`,
	imports: [DateRangeInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class ValueHostComponent {
	selected: DateRange | null = null;
	valueChangeCallback = (_value: unknown): void => {};
}

@Component({
	template: `<lu-date-range-input [(value)]="value" [disabled]="disabled()" [min]="min" [max]="max" [placeholder]="placeholder" />`,
	imports: [DateRangeInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class RangeHostComponent {
	value: DateRange | null = null;
	readonly disabled = signal(false);
	min: Date | null = null;
	max: Date | null = null;
	placeholder: string | undefined = undefined;
}

@Component({
	template: `<lu-date-range-input mode="month" [(value)]="value" />`,
	imports: [DateRangeInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class MonthHostComponent {
	value: DateRange | null = null;
}

@Component({
	template: `<lu-filter-pill label="Période"><lu-date-range-input [(value)]="value" /></lu-filter-pill>`,
	imports: [DateRangeInputComponent, FilterPillComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class FilterPillHostComponent {
	readonly value = signal<DateRange | null>(null);
}

@Component({
	template: `<lu-date-range-input [formControl]="formControl" />`,
	imports: [ReactiveFormsModule, DateRangeInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class FormControlHostComponent {
	formControl = new FormControl<DateRange | null>(null);
}

@Component({
	template: `<lu-date-range-input [formField]="rangeForm" />`,
	imports: [FormField, DateRangeInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SignalFormsHostComponent {
	readonly range = signal<DateRange | null>({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20) });
	readonly rangeForm = form(this.range);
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

	function createRangeHost(
		value: DateRange | null = null,
		min: Date | null = null,
		max: Date | null = null,
		disabled = false,
		placeholder: string | undefined = undefined,
	): ComponentFixture<RangeHostComponent> {
		TestBed.configureTestingModule({
			imports: [RangeHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(RangeHostComponent);
		fixture.componentInstance.value = value;
		fixture.componentInstance.disabled.set(disabled);
		fixture.componentInstance.min = min;
		fixture.componentInstance.max = max;
		fixture.componentInstance.placeholder = placeholder;
		fixture.detectChanges();

		return fixture;
	}

	function createFormControlHost(formControl: FormControl<DateRange | null>): ComponentFixture<FormControlHostComponent> {
		TestBed.configureTestingModule({
			imports: [FormControlHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(FormControlHostComponent);
		fixture.componentInstance.formControl = formControl;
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
		fixture.componentInstance.value.set(value as DateRange | null);
		fixture.detectChanges();

		return fixture;
	}

	it('should not emit valueChange at init if null value', () => {
		const valueChangeCallback = vi.fn();

		TestBed.configureTestingModule({
			imports: [ValueHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(ValueHostComponent);
		fixture.componentInstance.selected = null;
		fixture.componentInstance.valueChangeCallback = valueChangeCallback;
		fixture.detectChanges();

		expect(valueChangeCallback).toHaveBeenCalledTimes(0);
	});

	it('should not emit valueChange at init if there is a value', fakeAsync(() => {
		const valueChangeCallback = vi.fn();

		const today = new Date();

		const selected: DateRange = {
			start: today,
			end: addMonths(today, 1),
		};

		TestBed.configureTestingModule({
			imports: [ValueHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(ValueHostComponent);
		fixture.componentInstance.selected = selected;
		fixture.componentInstance.valueChangeCallback = valueChangeCallback;
		fixture.detectChanges();

		tick();
		expect(valueChangeCallback).toHaveBeenCalledTimes(0);
	}));

	it('should emit valueChange when the user enters a date with a keyboard', () => {
		const valueChangeCallback = vi.fn();

		TestBed.configureTestingModule({
			imports: [ValueHostComponent],
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		});

		const fixture = TestBed.createComponent(ValueHostComponent);
		fixture.componentInstance.selected = null;
		fixture.componentInstance.valueChangeCallback = valueChangeCallback;
		fixture.detectChanges();

		const input = (fixture.nativeElement as HTMLElement).querySelector('.mod-start > input') as HTMLInputElement;
		expect(input).toBeTruthy();

		typeInElement('18/06/2025', input, fixture);

		expect(valueChangeCallback).toHaveBeenCalledTimes(1);
		expect(valueChangeCallback).toHaveBeenCalledWith({
			start: new Date(2025, 5, 18),
			scope: 'day',
		});
	});

	for (const { locale, start, end } of [
		{ locale: 'fr-FR', start: '06/2025', end: '09/2025' },
		{ locale: 'de', start: '6/2025', end: '9/2025' },
	]) {
		it(`should emit the month range when the user types months with a keyboard in month mode in ${locale}`, () => {
			TestBed.configureTestingModule({
				imports: [MonthHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: locale }],
			});

			const fixture = TestBed.createComponent(MonthHostComponent);
			fixture.detectChanges();

			typeInElement(start, getInput(fixture, 'start'), fixture);
			typeInElement(end, getInput(fixture, 'end'), fixture);

			expect(fixture.componentInstance.value).toEqual({
				start: new Date('2025-06-01T00:00:00.000Z'),
				end: new Date('2025-09-01T00:00:00.000Z'),
				scope: 'month',
			});
		});
	}

	it('should emit value when the user enters only the end date with a keyboard', () => {
		// Arrange
		const valueChanges = vi.fn();
		const fixture = createRangeHost(null);
		(fixture.debugElement.query(By.directive(DateRangeInputComponent)).componentInstance as DateRangeInputComponent).value.subscribe((value) => valueChanges(value));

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
		const fixture = createRangeHost(null);

		// Act
		typeInElement('18/06/2025', getInput(fixture, 'start'), fixture);
		typeInElement('20/06/2025', getInput(fixture, 'end'), fixture);

		// Assert
		expect(fixture.componentInstance.value).toEqual({
			start: new Date(2025, 5, 18),
			end: new Date(2025, 5, 20),
			scope: 'day',
		});
	});

	it('should emit null when the user clears both dates', () => {
		// Arrange
		const fixture = createRangeHost({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20) });

		// Act
		typeInElement('', getInput(fixture, 'start'), fixture);
		typeInElement('', getInput(fixture, 'end'), fixture);

		// Assert
		expect(fixture.componentInstance.value).toBeNull();
	});

	it('should swap start and end on blur when the range is reversed', () => {
		// Arrange
		const fixture = createRangeHost(null);
		const startInput = getInput(fixture, 'start');

		// Act
		typeInElement('20/06/2025', getInput(fixture, 'end'), fixture);
		typeInElement('25/06/2025', startInput, fixture);
		startInput.dispatchEvent(new Event('blur'));
		fixture.detectChanges();

		// Assert
		expect(fixture.componentInstance.value).toEqual({
			start: new Date(2025, 5, 20),
			end: new Date(2025, 5, 25),
			scope: 'day',
		});
	});

	describe('unparsable text', () => {
		function createSignalFormsHost(): ComponentFixture<SignalFormsHostComponent> {
			TestBed.configureTestingModule({
				imports: [SignalFormsHostComponent],
				providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
			});
			const fixture = TestBed.createComponent(SignalFormsHostComponent);
			fixture.detectChanges();
			return fixture;
		}

		it('should clear the bound and report a date parse error to the signal forms field', () => {
			const fixture = createSignalFormsHost();
			const { range, rangeForm } = fixture.componentInstance;

			typeInElement('not a date', getInput(fixture, 'start'), fixture);

			expect(range()).toEqual({ start: undefined, end: new Date(2025, 5, 20), scope: 'day' });
			expect(rangeForm().errors()).toEqual([expect.objectContaining({ kind: 'date' })]);
		});

		it('should clear the parse error once a date is typed', () => {
			const fixture = createSignalFormsHost();
			const { range, rangeForm } = fixture.componentInstance;

			typeInElement('not a date', getInput(fixture, 'start'), fixture);
			typeInElement('15/06/2025', getInput(fixture, 'start'), fixture);

			expect(range()).toEqual({ start: new Date(2025, 5, 15), end: new Date(2025, 5, 20), scope: 'day' });
			expect(rangeForm().errors()).toEqual([]);
		});

		it('should report a date error to a reactive form control', () => {
			const formControl = new FormControl<DateRange | null>({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20) });
			const fixture = createFormControlHost(formControl);

			typeInElement('not a date', getInput(fixture, 'end'), fixture);

			expect(formControl.value).toEqual({ start: new Date(2025, 5, 18), end: undefined, scope: 'day' });
			expect(formControl.hasError('date')).toBe(true);
		});

		it('should ignore text that is not a date in a filter pill', () => {
			const fixture = createFilterPillHost({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20) });
			// The pill renders the input in its popover, outside of the fixture
			const startInput = document.querySelector('.mod-start > input') as HTMLInputElement;

			typeInElement('not a date', startInput, fixture);

			expect(fixture.componentInstance.value()).toEqual({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20) });
		});
	});

	describe('min / max', () => {
		it('should disable calendar cells before min', () => {
			// Arrange
			const fixture = createRangeHost(null, new Date(2025, 5, 10));
			const cmp = fixture.debugElement.query(By.directive(DateRangeInputComponent)).componentInstance as DateRangeInputComponent;

			// Assert
			expect(cmp.combinedGetCellInfo(new Date(2025, 5, 9), 'day').disabled).toBe(true);
			expect(cmp.combinedGetCellInfo(new Date(2025, 5, 10), 'day').disabled).toBe(false);
		});

		it('should disable calendar cells after max', () => {
			// Arrange
			const fixture = createRangeHost(null, null, new Date(2025, 5, 20));
			const cmp = fixture.debugElement.query(By.directive(DateRangeInputComponent)).componentInstance as DateRangeInputComponent;

			// Assert
			expect(cmp.combinedGetCellInfo(new Date(2025, 5, 21), 'day').disabled).toBe(true);
			expect(cmp.combinedGetCellInfo(new Date(2025, 5, 20), 'day').disabled).toBe(false);
		});
	});

	describe('disabled state', () => {
		it('should disable both inputs and the calendar toggle when disabled is set', async () => {
			// Arrange
			// Act
			const fixture = createRangeHost(null, null, null, true);
			await fixture.whenStable();

			// Assert
			expect(getInput(fixture, 'start').disabled).toBe(true);
			expect(getInput(fixture, 'end').disabled).toBe(true);
			expect(((fixture.nativeElement as HTMLElement).querySelector('.textField-input-affix-toggle') as HTMLButtonElement).disabled).toBe(true);
		});

		it('should enable both inputs back when disabled is unset', async () => {
			// Arrange
			const fixture = createRangeHost(null, null, null, true);
			await fixture.whenStable();

			// Act
			fixture.componentInstance.disabled.set(false);
			await fixture.whenStable();

			// Assert
			expect(getInput(fixture, 'start').disabled).toBe(false);
			expect(getInput(fixture, 'end').disabled).toBe(false);
		});
	});

	describe('placeholder', () => {
		it('should set the custom placeholder on both native inputs', () => {
			// Arrange
			const fixture = createRangeHost(null, null, null, false, 'jj-mm-aaaa');

			// Assert
			expect(getInput(fixture, 'start').placeholder).toBe('jj-mm-aaaa');
			expect(getInput(fixture, 'end').placeholder).toBe('jj-mm-aaaa');
		});

		it('should fall back to the localized date format on both native inputs when no placeholder is set', () => {
			// Arrange
			const fixture = createRangeHost();
			const expectedPlaceholder = getLocalizedDateFormat('fr-FR', 'day');

			// Assert
			expect(getInput(fixture, 'start').placeholder).toBe(expectedPlaceholder);
			expect(getInput(fixture, 'end').placeholder).toBe(expectedPlaceholder);
		});
	});

	it('should anchor the calendar on the end bound when the written range has no start', () => {
		const end = new Date(2025, 11, 31);
		// The component itself emits such a range when only the end field is filled
		const fixture = createRangeHost({ start: null, end } as unknown as DateRange);

		const dateRangeInput = fixture.debugElement.query(By.directive(DateRangeInputComponent)).componentInstance as DateRangeInputComponent;

		expect(dateRangeInput['currentDate']()).toEqual(startOfDay(end));
	});

	describe('range open on one of its bounds', () => {
		const noopPopover = { close: () => {} } as PopoverDirective;

		function getComponent(fixture: ComponentFixture<unknown>): DateRangeInputComponent {
			return fixture.debugElement.query(By.directive(DateRangeInputComponent)).componentInstance as DateRangeInputComponent;
		}

		it('should emit a start-only range when only the start date is filled', () => {
			// Arrange
			const fixture = createRangeHost();

			// Act
			typeInElement('18/06/2025', getInput(fixture, 'start'), fixture);

			// Assert
			expect(fixture.componentInstance.value).toEqual({ start: new Date(2025, 5, 18), scope: 'day' });
		});

		it('should fill the end bound when a date is picked while the end field is edited', () => {
			// Arrange
			const fixture = createRangeHost();
			const cmp = getComponent(fixture);
			cmp.editedField.set(1);

			// Act
			cmp.dateClicked(new Date(2025, 5, 20), noopPopover);

			// Assert
			expect(fixture.componentInstance.value).toEqual({ end: new Date(2025, 5, 20), scope: 'day' });
		});

		it('should move on to the start field once the end bound has been picked', () => {
			// Arrange
			const fixture = createRangeHost();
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
			const fixture = createRangeHost();
			const cmp = getComponent(fixture);
			cmp.editedField.set(1);
			cmp.dateClicked(new Date(2025, 5, 20), noopPopover);

			// Act
			cmp.dateClicked(new Date(2025, 5, 18), noopPopover);

			// Assert
			expect(fixture.componentInstance.value).toEqual({ start: new Date(2025, 5, 18), end: new Date(2025, 5, 20), scope: 'day' });
		});

		it('should invert the bounds when the start date picked on an end-only range is after the end date', () => {
			// Arrange
			const fixture = createRangeHost();
			const cmp = getComponent(fixture);
			cmp.editedField.set(1);
			cmp.dateClicked(new Date(2025, 5, 20), noopPopover);

			// Act
			cmp.dateClicked(new Date(2025, 5, 25), noopPopover);

			// Assert
			expect(fixture.componentInstance.value).toEqual({ start: new Date(2025, 5, 20), end: new Date(2025, 5, 25), scope: 'day' });
		});

		it('should close the calendar once the start date is picked on an end-only range', () => {
			// Arrange
			const fixture = createRangeHost();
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
			const fixture = createRangeHost();
			const endInput = getInput(fixture, 'end');

			// Act
			typeInElement('20/06/2025', endInput, fixture);
			endInput.dispatchEvent(new Event('blur'));
			fixture.detectChanges();

			// Assert
			expect(fixture.componentInstance.value).toEqual({ end: new Date(2025, 5, 20), scope: 'day' });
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
			const fixture = createRangeHost({ start: new Date(2025, 5, 18), scope: 'day' } as DateRange);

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
});
