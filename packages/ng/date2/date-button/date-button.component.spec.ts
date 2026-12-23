import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CalendarMode } from '../calendar2/calendar-mode';
import { CellStatus } from '../calendar2/cell-status';
import { DATE_FORMAT, DateFormat } from '../date2.type';
import { DateButtonComponent } from './date-button.component';

registerLocaleData(localeFr, 'fr-FR');

@Component({
	template: `<lu-date-button [formControl]="formControl" [min]="min()" [max]="max()" [mode]="mode()" [format]="format()" [getCellInfo]="getCellInfo()" />`,
	imports: [ReactiveFormsModule, DateButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
	readonly formControl = new FormControl<Date | string | null>(new Date(2024, 8, 16));
	readonly min = signal<Date | null>(null);
	readonly max = signal<Date | null>(null);
	readonly mode = signal<CalendarMode>('day');
	readonly format = signal<DateFormat>(DATE_FORMAT.DATE);
	readonly getCellInfo = signal<((day: Date, mode: CalendarMode) => CellStatus) | null>(null);
}

describe(DateButtonComponent.name, () => {
	let fixture: ComponentFixture<HostComponent>;
	let host: HostComponent;

	const buttons = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('lu-date-button > button'));
	const field = () => document.querySelector<HTMLInputElement>('lu-popover-content input');

	async function openPanel() {
		buttons()[1].click();
		await fixture.whenStable();
	}

	async function type(text: string) {
		field()!.focus();
		field()!.value = text;
		field()!.dispatchEvent(new Event('input'));
		await fixture.whenStable();
	}

	beforeEach(async () => {
		vi.useFakeTimers({ toFake: ['Date'], now: new Date(2024, 8, 18, 15, 30) });
		TestBed.configureTestingModule({ imports: [HostComponent], providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }] });
		fixture = TestBed.createComponent(HostComponent);
		host = fixture.componentInstance;
		await fixture.whenStable();
	});

	afterEach(() => {
		fixture.destroy();
		vi.useRealTimers();
	});

	it('selects today without opening the calendar', () => {
		expect(buttons()[0].textContent).toMatch(/^Aujourd.hui$/);

		buttons()[0].click();

		expect(host.formControl.value).toEqual(new Date(2024, 8, 18));
		expect(field()).toBeNull();
	});

	it('selects the current week in week mode', () => {
		host.mode.set('week');
		vi.setSystemTime(new Date(2024, 8, 20));
		fixture.detectChanges();

		buttons()[0].click();

		// Same value as a click on a week of the calendar: its fourth day
		expect(host.formControl.value).toEqual(new Date(2024, 8, 19));
	});

	it('emits an ISO string with the date-iso format', () => {
		host.format.set(DATE_FORMAT.DATE_ISO);
		fixture.detectChanges();

		buttons()[0].click();

		expect(host.formControl.value).toBe('2024-09-18');
	});

	it('disables only the today button when today cannot be picked', () => {
		const disabled = () => buttons().map((button) => button.disabled);
		expect(disabled()).toEqual([false, false]);

		host.min.set(new Date(2024, 8, 19));
		fixture.detectChanges();
		expect(disabled()).toEqual([true, false]);

		host.min.set(null);
		host.max.set(new Date(2024, 8, 17));
		fixture.detectChanges();
		expect(disabled()).toEqual([true, false]);

		host.max.set(null);
		host.getCellInfo.set(() => ({ classes: [], disabled: true }));
		fixture.detectChanges();
		expect(disabled()).toEqual([true, false]);
	});

	it.each<[CalendarMode, Date]>([
		['day', new Date(2024, 8, 18)],
		['week', new Date(2024, 8, 16)],
		['month', new Date(2024, 8, 1)],
		['year', new Date(2024, 0, 1)],
	])('gives getCellInfo the date of the calendar cell in %s mode', (mode, cell) => {
		host.mode.set(mode);
		host.getCellInfo.set((date) => ({ classes: [], disabled: date.getTime() === cell.getTime() }));
		fixture.detectChanges();

		expect(buttons()[0].disabled).toBe(true);
	});

	it('does not select today when the day changed and it went past max', () => {
		host.max.set(new Date(2024, 8, 18));
		fixture.detectChanges();
		vi.setSystemTime(new Date(2024, 8, 19, 9));

		buttons()[0].click();
		fixture.detectChanges();

		expect(host.formControl.value).toEqual(new Date(2024, 8, 16));
		expect(buttons()[0].disabled).toBe(true);
	});

	it('enables today again when the day changed and it reached min', () => {
		host.min.set(new Date(2024, 8, 19));
		fixture.detectChanges();
		expect(buttons()[0].disabled).toBe(true);
		vi.setSystemTime(new Date(2024, 8, 19, 9));

		(fixture.nativeElement as HTMLElement).querySelector('lu-date-button')!.dispatchEvent(new Event('pointerenter'));
		fixture.detectChanges();

		expect(buttons()[0].disabled).toBe(false);
	});

	it('closes the calendar when the control gets disabled', async () => {
		await openPanel();
		expect(field()).not.toBeNull();

		host.formControl.disable();
		await fixture.whenStable();

		expect(field()).toBeNull();
	});

	it('disables both buttons with the control', () => {
		host.formControl.disable();
		fixture.detectChanges();

		expect(buttons().map((button) => button.disabled)).toEqual([true, true]);
	});

	it('opens a text field and a calendar on the current value', async () => {
		await openPanel();

		expect(field()!.value).toBe('16/09/2024');
		expect(document.querySelector('lu-popover-content lu-calendar2')).not.toBeNull();
	});

	it('emits the clicked date once, then closes the calendar', async () => {
		const emitted: unknown[] = [];
		host.formControl.valueChanges.subscribe((value) => emitted.push(value));
		await openPanel();

		const day = Array.from(document.querySelectorAll<HTMLElement>('lu-popover-content .calendar-table-body-row-cell-action')).find((cell) => cell.textContent.trim().startsWith('20'));
		day!.click();
		await fixture.whenStable();

		expect(emitted).toEqual([new Date(2024, 8, 20)]);
		expect(field()).toBeNull();
		expect(host.formControl.touched).toBe(true);
	});

	it('emits a typed date, but neither an erased nor an out of bounds one', async () => {
		host.max.set(new Date(2024, 11, 31));
		fixture.detectChanges();
		await openPanel();

		await type('02/10/2024');
		expect(host.formControl.value).toEqual(new Date(2024, 9, 2));

		await type('');
		expect(host.formControl.value).toEqual(new Date(2024, 9, 2));

		await type('02/10/2025');
		expect(host.formControl.value).toEqual(new Date(2024, 9, 2));
	});

	it('ignores a typed date disabled by getCellInfo', async () => {
		host.getCellInfo.set((date) => ({ classes: [], disabled: date.getTime() === new Date(2024, 9, 2).getTime() }));
		fixture.detectChanges();
		await openPanel();

		await type('02/10/2024');
		expect(host.formControl.value).toEqual(new Date(2024, 8, 16));

		await type('03/10/2024');
		expect(host.formControl.value).toEqual(new Date(2024, 9, 3));
	});
});
