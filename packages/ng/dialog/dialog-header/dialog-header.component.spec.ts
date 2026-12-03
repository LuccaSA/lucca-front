import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { configureLuDialog, provideLuDialog } from '../dialog.providers';
import { LuDialogService } from '../dialog.service';
import { DialogComponent } from '../dialog/dialog.component';
import { LuDialogRef } from '../model';
import { DialogHeaderComponent } from './dialog-header.component';

/** A dialog whose title changes from one step to the next */
@Component({
	selector: 'lu-harvest-steps-dialog-test',
	imports: [DialogComponent, DialogHeaderComponent],
	template: `
		<lu-dialog>
			<lu-dialog-header>
				@switch (step()) {
					@case ('vegetable') {
						<h1>Pick a vegetable</h1>
					}
					@case ('date') {
						<h1 id="harvest-date-title">Pick a date</h1>
					}
				}
			</lu-dialog-header>
		</lu-dialog>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HarvestStepsDialogComponent {
	readonly step = signal<'vegetable' | 'date' | 'none'>('vegetable');
}

describe(DialogHeaderComponent.name, () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [configureLuDialog(), provideLuDialog()] });
	});

	function openSteps(): LuDialogRef<HarvestStepsDialogComponent> {
		const ref = TestBed.inject(LuDialogService).open({ content: HarvestStepsDialogComponent });
		TestBed.tick();
		return ref;
	}

	/** Dialogs live in an overlay, outside any fixture */
	function overlay(): HTMLElement {
		return TestBed.inject(OverlayContainer).getContainerElement();
	}

	function dialogElement(): HTMLElement | null {
		return overlay().querySelector('[role="dialog"]');
	}

	function title(): HTMLElement | null {
		return overlay().querySelector('h1');
	}

	describe('accessible name of the dialog', () => {
		it('should follow a title that changes', () => {
			// Arrange
			const ref = openSteps();
			const firstTitleId = title()?.id;

			// Act
			ref.instance!.step.set('date');
			TestBed.tick();

			// Assert
			expect(dialogElement()?.getAttribute('aria-labelledby')).not.toBe(firstTitleId);
			expect(dialogElement()?.getAttribute('aria-labelledby')).toBe(title()?.id);
		});

		it('should take the id set on a title that replaces the first one', () => {
			// Arrange
			const ref = openSteps();

			// Act
			ref.instance!.step.set('date');
			TestBed.tick();

			// Assert
			expect(dialogElement()?.getAttribute('aria-labelledby')).toBe('harvest-date-title');
		});

		it('should be removed when the title disappears', () => {
			// Arrange
			const ref = openSteps();

			// Act
			ref.instance!.step.set('none');
			TestBed.tick();

			// Assert
			expect(title()).toBeNull();
			expect(dialogElement()?.hasAttribute('aria-labelledby')).toBe(false);
		});
	});
});
