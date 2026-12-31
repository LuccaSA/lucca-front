import { OverlayRef } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, computed, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { isNotNil } from '@lucca-front/ng/core';
import { CoreSelectAddOptionStrategy } from '@lucca-front/ng/core-select';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { firstValueFrom } from 'rxjs';
import { filter } from 'rxjs/operators';
import { vi } from 'vitest';
import { TestEntity, runALuSelectInputComponentTestSuite } from '../../core-select/input/select-input.component.spec';
import { LuSimpleSelectInputComponent } from './select-input.component';

type Entity = { id: number; name: string };

const options: TestEntity[] = [
	{ id: 1, name: 'test 1' },
	{ id: 2, name: 'test 2' },
	{ id: 3, name: 'test 3' },
];

@Component({
	selector: 'lu-simple-select-ng-model-host',
	imports: [FormsModule, LuSimpleSelectInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: ` <lu-simple-select [ngModel]="selected" (ngModelChange)="setSelected($event)" [options]="options" clearable /> `,
})
class SimpleSelectNgModelHostComponent {
	selected: TestEntity | null = null;

	options: TestEntity[] = options;

	setSelected(value: TestEntity | null): void {
		this.selected = value;
	}
}

@Component({
	selector: 'lu-simple-select-form-control-host',
	imports: [ReactiveFormsModule, LuSimpleSelectInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: ` <lu-simple-select [formControl]="formControl" [options]="options" clearable /> `,
})
class SimpleSelectFormControlHostComponent {
	formControl = new FormControl<TestEntity | null>(null);

	options: TestEntity[] = options;
}

@Component({
	selector: 'lu-simple-select-form-field-host',
	imports: [ReactiveFormsModule, FormFieldComponent, LuSimpleSelectInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-form-field label="Vegetable">
			<lu-simple-select [formControl]="formControl" [options]="options" />
		</lu-form-field>
	`,
})
class SimpleSelectFormFieldHostComponent {
	formControl = new FormControl<TestEntity | null>(options[0]);

	options: TestEntity[] = options;
}

@Component({
	selector: 'lu-simple-select-presentation-host',
	imports: [ReactiveFormsModule, FormFieldComponent, LuSimpleSelectInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-form-field label="Answer" presentation>
			<lu-simple-select [formControl]="formControl" [options]="options" />
		</lu-form-field>
	`,
})
class SimpleSelectPresentationHostComponent {
	formControl = new FormControl<boolean | number | null>(null);

	options = [true, false, 0, 1];
}

describe('LuSimpleSelectInputComponent', () => {
	let fixture: ComponentFixture<LuSimpleSelectInputComponent<Entity>>;

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [LuSimpleSelectInputComponent, SimpleSelectNgModelHostComponent, SimpleSelectFormControlHostComponent],
		});

		fixture = TestBed.createComponent<LuSimpleSelectInputComponent<Entity>>(LuSimpleSelectInputComponent);
		fixture.detectChanges();
	});

	runALuSelectInputComponentTestSuite<Entity>({
		getFixture: () => fixture,
		exampleValue: { id: 1, name: 'test' },
		emptyValue: null,
		toValue: (option) => option,
		clearerSelector: '.simpleSelect-field-clear',
		inputBoundToClue: true,
	});

	function nativeElement(): HTMLElement {
		return fixture.nativeElement as HTMLElement;
	}

	function displayedValue(): string {
		fixture.detectChanges();
		return nativeElement().querySelector('.simpleSelect-field-value')?.textContent?.trim() ?? '';
	}

	function clearer(): HTMLElement | null {
		fixture.detectChanges();
		return nativeElement().querySelector<HTMLElement>('.simpleSelect-field-clear');
	}

	describe('selected value display', () => {
		it('should display nothing when there is no value', () => {
			// Assert
			expect(displayedValue()).toBe('');
		});

		it('should display the name of the selected option', () => {
			// Act
			fixture.componentInstance.writeValue(options[1]);

			// Assert
			expect(displayedValue()).toBe('test 2');
		});

		it('should display the configured placeholder while there is no value', () => {
			// Arrange
			const input = nativeElement().querySelector('input') as HTMLInputElement;

			// Act
			fixture.componentRef.setInput('placeholder', 'Pick one');
			fixture.detectChanges();

			// Assert
			expect(input.getAttribute('placeholder')).toBe('Pick one');
		});

		it('should fall back to the translated placeholder once a value is set', () => {
			// Arrange
			const input = nativeElement().querySelector('input') as HTMLInputElement;
			fixture.componentRef.setInput('placeholder', 'Pick one');
			fixture.detectChanges();

			// Act
			fixture.componentInstance.writeValue(options[0]);
			fixture.detectChanges();

			// Assert
			expect(input.getAttribute('placeholder')).toBe(fixture.componentInstance.intl().placeholder);
		});

		it('should update the display when the value changes', () => {
			// Arrange
			fixture.componentInstance.writeValue(options[0]);
			expect(displayedValue()).toBe('test 1');

			// Act
			fixture.componentInstance.writeValue(options[2]);

			// Assert
			expect(displayedValue()).toBe('test 3');
		});
	});

	describe('value emission', () => {
		it('should emit the option picked in the panel', async () => {
			// Arrange
			const onChange = vi.fn();
			const component = fixture.componentInstance;
			component.registerOnChange(onChange);
			fixture.componentRef.setInput('options', options);
			component.openPanel();
			await waitForPanel(component);

			// Act
			component.panelRef?.emitValue(options[1]);

			// Assert
			expect(onChange).toHaveBeenCalledExactlyOnceWith(options[1]);
			expect(component.value).toEqual(options[1]);
		});

		it('should replace the previous value when another option is picked', async () => {
			// Arrange
			const onChange = vi.fn();
			const component = fixture.componentInstance;
			component.registerOnChange(onChange);
			fixture.componentRef.setInput('options', options);
			component.writeValue(options[0]);

			// Act
			component.openPanel();
			await waitForPanel(component);
			component.panelRef?.emitValue(options[2]);

			// Assert
			expect(onChange).toHaveBeenCalledExactlyOnceWith(options[2]);
			expect(component.value).toEqual(options[2]);
		});

		it('should not emit a value when the parent writes one (with NgModel)', () => {
			// Arrange
			const hostFixture = TestBed.createComponent(SimpleSelectNgModelHostComponent);
			const hostComponent = hostFixture.componentInstance;
			vi.spyOn(hostComponent, 'setSelected');

			// Act
			hostComponent.selected = options[0];
			hostFixture.detectChanges();

			// Assert
			expect(hostComponent.setSelected).not.toHaveBeenCalled();
		});

		it('should not emit a value when the parent writes one (with FormControl)', () => {
			// Arrange
			const hostFixture = TestBed.createComponent(SimpleSelectFormControlHostComponent);
			hostFixture.detectChanges();
			const valueChanges = vi.fn();
			hostFixture.componentInstance.formControl.valueChanges.subscribe(valueChanges);

			// Act
			hostFixture.componentInstance.formControl.setValue(options[0], { emitEvent: false });
			hostFixture.detectChanges();

			// Assert
			expect(valueChanges).not.toHaveBeenCalled();
		});
	});

	describe('clearable', () => {
		it('should not display the clearer when the select is not clearable', () => {
			// Act
			fixture.componentInstance.writeValue(options[0]);

			// Assert
			expect(clearer()).toBeNull();
		});

		it('should not display the clearer when there is no value', () => {
			// Act
			fixture.componentRef.setInput('clearable', true);

			// Assert
			expect(clearer()).toBeNull();
		});

		it('should display the clearer when the select is clearable and has a value', () => {
			// Act
			fixture.componentRef.setInput('clearable', true);
			fixture.componentInstance.writeValue(options[0]);

			// Assert
			expect(clearer()).not.toBeNull();
		});

		it('should emit null and reset the display when clearing', () => {
			// Arrange
			const onChange = vi.fn();
			fixture.componentInstance.registerOnChange(onChange);
			fixture.componentRef.setInput('clearable', true);
			fixture.componentInstance.writeValue(options[0]);

			// Act
			clearer()?.click();

			// Assert
			expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
			expect(displayedValue()).toBe('');
		});
	});

	describe('defaultValue', () => {
		beforeEach(() => {
			fixture.componentRef.setInput('clearable', true);
			// A copy, to check the default value is compared with the option comparer rather than by reference
			fixture.componentRef.setInput('defaultValue', { ...options[0] });
		});

		it('should not offer to clear the default value', () => {
			// Act
			fixture.componentInstance.writeValue(options[0]);
			fixture.detectChanges();

			// Assert
			expect(fixture.componentInstance.isFilterPillDefault()).toBe(true);
			expect(clearer()).toBeNull();
		});

		it('should restore the default value when clearing', () => {
			// Arrange
			const onChange = vi.fn();
			fixture.componentInstance.registerOnChange(onChange);
			fixture.componentInstance.writeValue(options[1]);
			fixture.detectChanges();

			// Act
			clearer()?.click();
			fixture.detectChanges();

			// Assert
			expect(onChange).toHaveBeenCalledExactlyOnceWith(options[0]);
			expect(fixture.componentInstance.isFilterPillDefault()).toBe(true);
			expect(clearer()).toBeNull();
		});
	});

	describe('disabled', () => {
		it('should disable the input when disabled', async () => {
			// Act
			fixture.componentInstance.setDisabledState(true);
			fixture.detectChanges();
			// The disabled binding goes through NgModel, which applies it asynchronously
			await fixture.whenStable();

			// Assert
			expect((nativeElement().querySelector('input') as HTMLInputElement).disabled).toBe(true);
		});

		it('should hide the clearer when disabled', () => {
			// Arrange
			fixture.componentRef.setInput('clearable', true);
			fixture.componentInstance.writeValue(options[0]);
			expect(clearer()).not.toBeNull();

			// Act
			fixture.componentInstance.setDisabledState(true);

			// Assert
			expect(clearer()).toBeNull();
		});
	});

	describe('accessible name', () => {
		function valueId(element: HTMLElement): string {
			return element.querySelector('.simpleSelect-field-value')?.id ?? '';
		}

		it('should label the combobox with the selected value when used standalone', () => {
			// Assert
			const element = nativeElement();
			expect(element.querySelector('input')?.getAttribute('aria-labelledby')).toBe(valueId(element));
		});

		it('should label the combobox with the form field label then the selected value', async () => {
			// Arrange
			const hostFixture = TestBed.createComponent(SimpleSelectFormFieldHostComponent);
			hostFixture.detectChanges();
			const formField = hostFixture.debugElement.query(By.directive(FormFieldComponent)).componentInstance as FormFieldComponent;

			// Act
			await firstValueFrom(formField.ready$.pipe(filter(Boolean)));
			hostFixture.detectChanges();

			// Assert
			const element = hostFixture.nativeElement as HTMLElement;
			const combobox = element.querySelector('input');
			expect(combobox?.getAttribute('aria-labelledby')).toBe(`${combobox?.id}-label ${valueId(element)}`);
			expect(element.querySelector(`#${valueId(element)}`)?.textContent).toContain('test 1');
		});
	});
	describe('presentation mode', () => {
		function renderPresentation(value: boolean | number | null): HTMLElement {
			const hostFixture = TestBed.createComponent(SimpleSelectPresentationHostComponent);
			hostFixture.componentInstance.formControl.setValue(value);
			hostFixture.detectChanges();
			return hostFixture.nativeElement as HTMLElement;
		}

		it.each([false, 0])('should display a falsy selected option (%s) as a value', (value) => {
			// Act
			const host = renderPresentation(value);

			// Assert
			expect(host.querySelector('lu-presentation-no-value')).toBeNull();
		});

		it('should display the empty value when no option is selected', () => {
			// Act
			const host = renderPresentation(null);

			// Assert
			expect(host.querySelector('lu-presentation-no-value')).not.toBeNull();
		});
	});

	describe('panel position', () => {
		const moreOptions: Entity[] = [...options, { id: 4, name: 'test 4' }];

		/** Opens the panel with the given height, in an overlay bounding box with the given height (happy-dom lays nothing out) */
		async function openPanel(paneHeight: number, boxHeight: number): Promise<ReturnType<typeof vi.spyOn<OverlayRef, 'updatePosition'>>> {
			const component = fixture.componentInstance;
			fixture.componentRef.setInput('options', options);
			component.openPanel();
			await waitForPanel(component);
			TestBed.tick();
			resizePane(paneHeight);
			vi.spyOn(document.querySelector<HTMLElement>('.cdk-overlay-connected-position-bounding-box')!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 40, 200, boxHeight));
			// Lets the panel take note of this layout
			fixture.componentRef.setInput('options', [...options]);
			TestBed.tick();
			return vi.spyOn(OverlayRef.prototype, 'updatePosition');
		}

		function resizePane(height: number): void {
			vi.spyOn(document.querySelector<HTMLElement>('.cdk-overlay-pane')!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 40, 200, height));
		}

		afterEach(() => vi.restoreAllMocks());

		it('should not position the panel again when new options leave it and its field in place', async () => {
			// Arrange
			const updatePosition = await openPanel(100, 500);

			// Act
			fixture.componentRef.setInput('options', moreOptions);
			TestBed.tick();

			// Assert
			expect(updatePosition).not.toHaveBeenCalled();
		});

		it('should position the panel again when new options resize it', async () => {
			// Arrange
			const updatePosition = await openPanel(100, 500);
			resizePane(160);

			// Act
			fixture.componentRef.setInput('options', moreOptions);
			TestBed.tick();

			// Assert
			expect(updatePosition).toHaveBeenCalledOnce();
		});

		it('should position the panel again when it fills the space left below its field, so that it can flip above', async () => {
			// Arrange
			const updatePosition = await openPanel(160, 160);

			// Act
			fixture.componentRef.setInput('options', moreOptions);
			TestBed.tick();

			// Assert
			expect(updatePosition).toHaveBeenCalledOnce();
		});
	});
});

// openPanel() defers panel creation via setTimeout, wait until panelRef is set
function waitForPanel(componentInstance: LuSimpleSelectInputComponent<Entity>) {
	return vi.waitUntil(() => isNotNil(componentInstance.panelRef));
}

const people: TestEntity[] = ['Alice', 'Bruno', 'Camille', 'Charlotte', 'Denis', 'Eva'].map((name, id) => ({ id, name }));

@Component({
	selector: 'lu-simple-select-filtered-host',
	imports: [ReactiveFormsModule, LuSimpleSelectInputComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<lu-simple-select [formControl]="person" [options]="filteredPeople()" (clueChange)="clue.set($event)" [addOptionStrategy]="addOptionStrategy()" (addOption)="addedOption.set($event)" />
	`,
})
class SimpleSelectFilteredHostComponent {
	readonly addOptionStrategy = signal<CoreSelectAddOptionStrategy>('never');
	readonly addedOption = signal<string | null>(null);
	readonly clue = signal('');
	readonly filteredPeople = computed(() => people.filter((p) => p.name.toLowerCase().includes(this.clue().toLowerCase())));
	readonly person = new FormControl<TestEntity | null>(null);
}

// Without zone.js, the options filtered from `clueChange` reach the panel at the next change detection,
// which a quick Enter can beat
describe('LuSimpleSelectInputComponent zoneless', () => {
	let fixture: ComponentFixture<SimpleSelectFilteredHostComponent>;

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
		fixture = TestBed.createComponent(SimpleSelectFilteredHostComponent);
		await fixture.whenStable();
	});

	afterEach(() => fixture.destroy());

	function combobox(): HTMLInputElement {
		return (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[role="combobox"]')!;
	}

	function type(clue: string): void {
		combobox().value = clue;
		combobox().dispatchEvent(new Event('input'));
	}

	function pressEnter(): KeyboardEvent {
		const event = new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true, cancelable: true });
		combobox().dispatchEvent(event);
		return event;
	}

	it('should pick the first match of the search when Enter follows the typing at once', async () => {
		// Arrange
		combobox().click();
		await fixture.whenStable();

		// Act
		type('cha');
		pressEnter();

		// Assert
		expect(fixture.componentInstance.person.value).toEqual(people[3]);
	});

	it('should pick the first match of the search when the panel was opened just before', () => {
		// Act
		combobox().click();
		type('cha');
		pressEnter();

		// Assert
		expect(fixture.componentInstance.person.value).toEqual(people[3]);
	});

	it('should pick the option the arrow keys highlighted in the filtered list', async () => {
		// Arrange
		combobox().click();
		type('a');
		await fixture.whenStable();

		// Act
		combobox().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', keyCode: 40, bubbles: true, cancelable: true }));
		pressEnter();

		// Assert: Alice, Camille, Charlotte, Eva match
		expect(fixture.componentInstance.person.value).toEqual(people[2]);
	});

	it('should move from the first match when an arrow key follows the typing at once', async () => {
		// Arrange
		combobox().click();
		await fixture.whenStable();

		// Act
		type('a');
		combobox().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', keyCode: 40, bubbles: true, cancelable: true }));
		pressEnter();

		// Assert: Alice, Camille, Charlotte, Eva match
		expect(fixture.componentInstance.person.value).toEqual(people[2]);
	});

	it('should pick nothing when the search matches nothing', async () => {
		// Arrange
		combobox().click();
		await fixture.whenStable();

		// Act
		type('zzz');
		const event = pressEnter();

		// Assert
		expect(event.defaultPrevented).toBe(true);
		expect(fixture.componentInstance.person.value).toBeNull();
	});

	it('should add the search when it matches nothing and the add option shows', async () => {
		// Arrange
		fixture.componentInstance.addOptionStrategy.set('if-not-empty-clue');
		combobox().click();
		await fixture.whenStable();

		// Act
		type('Zoé');
		pressEnter();

		// Assert
		expect(fixture.componentInstance.addedOption()).toBe('Zoé');
		expect(fixture.componentInstance.person.value).toBeNull();
	});
});
