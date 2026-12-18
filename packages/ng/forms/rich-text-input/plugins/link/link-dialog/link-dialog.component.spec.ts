import { OverlayContainer } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { configureLuDialog, LuDialogRef, LuDialogService, provideLuDialog } from '@lucca-front/ng/dialog';
import { LinkDialogComponent } from './link-dialog.component';

describe(LinkDialogComponent.name, () => {
	let ref: LuDialogRef<LinkDialogComponent>;
	let results: (string | undefined)[];

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [configureLuDialog(), provideLuDialog()] });
		ref = TestBed.inject(LuDialogService).open({ content: LinkDialogComponent, data: { url: '', canDelete: false } });
		results = [];
		ref.result$.subscribe((result) => results.push(result));
		TestBed.tick();
	});

	/** Dialogs live in an overlay, outside any fixture */
	function overlay(): HTMLElement {
		return TestBed.inject(OverlayContainer).getContainerElement();
	}

	function fillAndSubmit(href: string): void {
		const input = overlay().querySelector<HTMLInputElement>('input')!;
		input.value = href;
		input.dispatchEvent(new Event('input'));
		overlay().querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
		TestBed.tick();
	}

	describe('save', () => {
		it.each([
			['keep an already encoded address as is', 'https://example.org/my%20garden', 'https://example.org/my%20garden'],
			['encode the spaces of an address', 'https://example.org/my garden', 'https://example.org/my%20garden'],
			['encode a lone percent sign', 'https://example.org/sale-50%', 'https://example.org/sale-50%25'],
		])('should %s', (_, href, expected) => {
			// Act
			fillAndSubmit(href);

			// Assert
			expect(results).toEqual([expected]);
		});

		it('should stay open while the address is empty', () => {
			// Act
			fillAndSubmit('');

			// Assert
			expect(results).toEqual([]);
			expect(overlay().querySelector('[role="dialog"]')).not.toBeNull();
		});
	});
});
