describe('ALuSelectInputComponent', () => {
	it('should not fail because test suite is empty', () => {});
});

import { ComponentFixture } from '@angular/core/testing';
import { ALuSelectInputComponent } from './select-input.component';

export type TestEntity = { id: number; name: string };

type LuSelectInputComponentTestSuiteConfig<TValue> = {
	getFixture: () => ComponentFixture<ALuSelectInputComponent<TestEntity, TValue>>;
	exampleValue: TValue;
	emptyValue: TValue;
	clearerSelector: string;
	/** Whether the input displays the clue through a binding, so the browser must not insert the opening key itself */
	inputBoundToClue: boolean;
};

/**
 * These tests are common to simple and multi select input components
 */
export function runALuSelectInputComponentTestSuite<TValue>(config: LuSelectInputComponentTestSuiteConfig<TValue>): void {
	let component: ALuSelectInputComponent<TestEntity, TValue>;
	let fixture: ComponentFixture<ALuSelectInputComponent<TestEntity, TValue>>;
	let nativeElement: HTMLElement;

	beforeEach(() => {
		vi.useFakeTimers();
		fixture = config.getFixture();
		component = fixture.componentInstance;
		nativeElement = fixture.nativeElement as HTMLElement;
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('should openPanel when ArrowDown', async () => {
		// Arrange
		const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });

		// Act
		nativeElement.dispatchEvent(event);
		await vi.runAllTimersAsync();

		// Assert
		expect(component.isPanelOpen).toBe(true);
	});

	it.each(['a', 'A', 'À'])('should openPanel and emit clueChange when pressing %s and select is searchable', async (key) => {
		// Arrange
		const event = new KeyboardEvent('keydown', { key });
		const clueChangeSpy = vi.spyOn(component.clueChange$, 'next');
		component.clueChange$.subscribe(); // Emulate a `(clueChange)=""` binding

		// Act
		nativeElement.dispatchEvent(event);
		await vi.runAllTimersAsync();

		// Assert
		expect(component.isPanelOpen).toBe(true);
		expect(clueChangeSpy).toHaveBeenCalledWith(key);
	});

	it(`should ${config.inputBoundToClue ? '' : 'not '}prevent the browser from inserting the letter that opens the panel`, async () => {
		// Arrange
		const event = new KeyboardEvent('keydown', { key: 'a', cancelable: true });
		component.clueChange$.subscribe(); // Emulate a `(clueChange)=""` binding

		// Act
		nativeElement.dispatchEvent(event);
		await vi.runAllTimersAsync();

		// Assert
		expect(component.isPanelOpen).toBe(true);
		expect(event.defaultPrevented).toBe(config.inputBoundToClue);
	});

	it.each(['a', 'A', 'À'])('should openPanel and not emit clueChange when pressing %s and select is not searchable', async (key) => {
		// Arrange
		const event = new KeyboardEvent('keydown', { key });
		const clueChangeSpy = vi.spyOn(component.clueChange$, 'next');

		// Act
		nativeElement.dispatchEvent(event);
		await vi.runAllTimersAsync();

		// Assert
		expect(component.isPanelOpen).toBe(true);
		expect(clueChangeSpy).not.toHaveBeenCalled();
	});

	it('should openPanel and but not emit clueChange when pressing Space', async () => {
		// Arrange
		const event = new KeyboardEvent('keydown', { key: ' ' });
		const clueChangeSpy = vi.spyOn(component.clueChange$, 'next');

		// Act
		nativeElement.dispatchEvent(event);
		await vi.runAllTimersAsync();

		// Assert
		expect(component.isPanelOpen).toBe(true);
		expect(clueChangeSpy).not.toHaveBeenCalled();
	});

	it('should not open the panel when clicking the clearer', () => {
		// Arrange
		fixture.componentRef.setInput('clearable', true);
		component.setValue(config.exampleValue);
		fixture.detectChanges();

		const clearer = nativeElement.querySelector(config.clearerSelector);

		if (!(clearer instanceof HTMLElement)) {
			throw new Error('Clearer not found');
		}

		// Act
		clearer.click();

		// Assert
		expect(component.isPanelOpen).toBe(false);
		expect(component.value()).toEqual(config.emptyValue);
	});

	it.each(['ArrowLeft', 'ArrowRight', 'Backspace', 'Meta'])('should not open the panel when sending not a letter events (%s)', (key) => {
		// Arrange
		const event = new KeyboardEvent('keydown', { key });
		const clueChangeSpy = vi.spyOn(component.clueChange$, 'next');

		// Act
		nativeElement.dispatchEvent(event);

		// Assert
		expect(component.isPanelOpen).toBe(false);
		expect(clueChangeSpy).not.toHaveBeenCalled();
	});

	it('should not throw nor open the panel on a keydown event without key (e.g. browser autofill)', () => {
		// Arrange
		const event = new Event('keydown');

		// Act
		nativeElement.dispatchEvent(event);

		// Assert
		expect(component.isPanelOpen).toBe(false);
	});

	it('should stay non-searchable once the panel has been opened', async () => {
		// Arrange — no `(clueChange)` binding, so the select must never turn searchable
		const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });

		// Act
		nativeElement.dispatchEvent(event);
		await vi.runAllTimersAsync();
		fixture.detectChanges();

		// Assert
		expect(component.isPanelOpen).toBe(true);
		expect(component.searchable).toBe(false);
	});

	it('should update filter pill disabled signal when disabled state changes', () => {
		// Assert initial state
		expect(component.filterPillDisabled?.()).toBe(false);

		// Act
		fixture.componentRef.setInput('disabled', true);

		// Assert
		expect(component.filterPillDisabled?.()).toBe(true);
	});
}
