import { ChangeDetectionStrategy, Component, LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LuPluralForms } from '@lucca-front/ng/core';
import { TestEntity } from '../../../core-select/input/select-input.component.spec';
import { LuMultiSelectInputComponent } from '../../input';
import { LuMultiDisplayerDirective } from '../displayer.directive';
import { LuMultiSelectCounterDisplayerComponent } from './counter-displayer.component';

const options: TestEntity[] = Array.from({ length: 22 }, (_, i) => ({ id: i + 1, name: `test ${i + 1}` }));

@Component({
	selector: 'lu-multi-select-counter-displayer-host',
	imports: [ReactiveFormsModule, LuMultiSelectInputComponent, LuMultiDisplayerDirective, LuMultiSelectCounterDisplayerComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-multi-select #selectRef [formControl]="formControl" [options]="options">
			<ng-container *luMultiDisplayer="let values; select: selectRef">
				<lu-multi-select-counter-displayer [selected]="values" [labelFn]="labelFn" [label]="label" />
			</ng-container>
		</lu-multi-select>
	`,
})
class CounterDisplayerHostComponent {
	formControl = new FormControl<TestEntity[]>([], { nonNullable: true });
	options: TestEntity[] = options;
	labelFn?: (count: number) => string | LuPluralForms;
	label?: string;
}

const pluralFormsLabelFn = (count: number) => ({ few: `${count} few-form`, many: `${count} many-form`, other: `${count} other-form` });

function render(count: number, config: Pick<CounterDisplayerHostComponent, 'labelFn' | 'label'>): string {
	// A fresh TestBed per call: LOCALE_ID has to be provided before the first component is instantiated
	TestBed.resetTestingModule();
	TestBed.configureTestingModule({
		imports: [CounterDisplayerHostComponent],
		providers: [{ provide: LOCALE_ID, useValue: 'pl' }],
	});

	const fixture = TestBed.createComponent(CounterDisplayerHostComponent);
	Object.assign(fixture.componentInstance, config);
	fixture.componentInstance.formControl.setValue(options.slice(0, count));
	fixture.detectChanges();

	return (fixture.nativeElement as HTMLElement).querySelector('.multipleSelect-displayer-chip')?.textContent?.trim() ?? '';
}

describe('LuMultiSelectCounterDisplayerComponent', () => {
	describe('plural resolution of labelFn (via LuPluralForms)', () => {
		it('should use the "few" form for 2 selected values', () => {
			expect(render(2, { labelFn: pluralFormsLabelFn })).toBe('2 few-form');
		});

		it('should use the "many" form for 5 selected values', () => {
			expect(render(5, { labelFn: pluralFormsLabelFn })).toBe('5 many-form');
		});

		it('should use the "few" form for 22 selected values', () => {
			expect(render(22, { labelFn: pluralFormsLabelFn })).toBe('22 few-form');
		});
	});

	it('should display the string returned by labelFn as is', () => {
		expect(render(2, { labelFn: (count) => `${count} selected` })).toBe('2 selected');
	});

	it('should prefix the deprecated label with the number of selected values', () => {
		expect(render(2, { label: 'items' })).toBe('2 items');
	});

	it('should only display the number of selected values without any label', () => {
		expect(render(2, {})).toBe('2');
	});
});
