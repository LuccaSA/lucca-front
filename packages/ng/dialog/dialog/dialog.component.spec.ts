import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { configureLuDialog, provideLuDialog } from '../dialog.providers';
import { LuDialogService } from '../dialog.service';
import { injectDialogData, LuDialogConfig } from '../model';
import { DialogComponent } from './dialog.component';

interface HarvestFormData {
	/** Where the `.luDialog-autofocus` marker sits, if anywhere */
	marker: 'none' | 'onInputWrapper' | 'onField';
	stacked?: boolean;
}

@Component({
	selector: 'lu-harvest-form-dialog-test',
	imports: [DialogComponent],
	template: `
		<lu-dialog [stacked]="data.stacked ?? false">
			<button type="button">Help</button>
			<input class="luNativeInput" aria-label="Vegetable" />
			@switch (data.marker) {
				@case ('onInputWrapper') {
					<div class="luDialog-autofocus"><input class="luNativeInput" aria-label="Quantity" /></div>
				}
				@case ('onField') {
					<textarea class="luDialog-autofocus" aria-label="Notes"></textarea>
				}
			}
		</lu-dialog>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HarvestFormDialogComponent {
	readonly data = injectDialogData<HarvestFormData>();
}

describe(DialogComponent.name, () => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [configureLuDialog(), provideLuDialog()] });
	});

	function open(config: Omit<LuDialogConfig<HarvestFormDialogComponent>, 'content'>): void {
		TestBed.inject(LuDialogService).open({ content: HarvestFormDialogComponent, ...config });
		TestBed.tick();
	}

	/** Dialogs live in an overlay, outside any fixture */
	function overlay(): HTMLElement {
		return TestBed.inject(OverlayContainer).getContainerElement();
	}

	function focusedLabel(): string | null {
		return document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim() ?? null;
	}

	describe('autoFocus: first-input', () => {
		it.each<{ marker: HarvestFormData['marker']; focused: string }>([
			{ marker: 'none', focused: 'Vegetable' },
			{ marker: 'onInputWrapper', focused: 'Quantity' },
			{ marker: 'onField', focused: 'Notes' },
		])('should focus $focused when the autofocus marker is $marker', ({ marker, focused }) => {
			// Act
			open({ data: { marker }, autoFocus: 'first-input' });

			// Assert
			expect(focusedLabel()).toBe(focused);
		});

		it('should let cdkConfigOverride.autoFocus decide', () => {
			// Act
			open({ data: { marker: 'none' }, autoFocus: 'first-input', cdkConfigOverride: { autoFocus: 'dialog' } });

			// Assert
			expect(document.activeElement).toBe(overlay().querySelector('[role="dialog"]'));
		});
	});

	describe('stacked', () => {
		it('should mark the overlay wrapper of the dialog, and only it', () => {
			// Act
			open({ data: { marker: 'none', stacked: true } });

			// Assert
			const wrapper = overlay().querySelector('[role="dialog"]')?.closest('.cdk-global-overlay-wrapper');
			expect(wrapper?.classList).toContain('mod-stacked');
			expect(overlay().classList).not.toContain('mod-stacked');
		});

		it('should not mark the overlay wrapper by default', () => {
			// Act
			open({ data: { marker: 'none' } });

			// Assert
			expect(overlay().querySelector('.mod-stacked')).toBeNull();
		});
	});
});
