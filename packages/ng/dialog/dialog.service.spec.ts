import { OverlayContainer } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, inject, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EMPTY, Observable, of, Subject } from 'rxjs';
import { configureLuDialog, provideLuDialog } from './dialog.providers';
import { LuDialogService } from './dialog.service';
import { injectDialogRef, LuDialogConfig, LuDialogRef } from './model';

@Component({
	selector: 'lu-garden-dialog-test',
	template: '<p>Vegetable patch</p>',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class GardenDialogComponent {
	readonly ref = injectDialogRef<string>();
	readyToLeave = true;
}

@Component({
	selector: 'lu-garden-template-host-test',
	template: '<ng-template #content><p>Vegetable patch</p></ng-template>',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class GardenTemplateHostComponent {
	readonly content = viewChild.required<TemplateRef<unknown>>('content');
}

/** Provides its own dialog service, like a dropdown action opening a dialog */
@Component({
	selector: 'lu-garden-trigger-test',
	template: '',
	providers: [provideLuDialog()],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class GardenTriggerComponent {
	readonly dialog = inject(LuDialogService);
}

type GardenDialogConfig = Omit<LuDialogConfig<GardenDialogComponent>, 'content'>;

describe(LuDialogService.name, () => {
	let service: LuDialogService;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [configureLuDialog(), provideLuDialog()] });
		service = TestBed.inject(LuDialogService);
	});

	function open(config: GardenDialogConfig = {}): LuDialogRef<GardenDialogComponent> {
		const ref = service.open({ content: GardenDialogComponent, ...config });
		TestBed.tick();
		return ref;
	}

	function openTemplate(config: Omit<LuDialogConfig<unknown>, 'content'>): LuDialogRef<unknown> {
		const host = TestBed.createComponent(GardenTemplateHostComponent);
		host.detectChanges();
		const ref = service.open({ content: host.componentInstance.content(), ...config });
		TestBed.tick();
		return ref;
	}

	/** Dialogs live in an overlay, outside any fixture */
	function overlay(): HTMLElement {
		return TestBed.inject(OverlayContainer).getContainerElement();
	}

	function dialogElement(): HTMLElement | null {
		return overlay().querySelector('[role="dialog"], [role="alertdialog"]');
	}

	function pressEscape(target: Element | null = dialogElement()): void {
		target?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
	}

	function clickBackdrop(): void {
		overlay().querySelector<HTMLElement>('.dialog_backdrop')?.click();
	}

	describe('dismiss()', () => {
		it('should close the dialog as dismissed when no guard is set', () => {
			// Arrange
			const ref = open();
			const closed = vi.fn();
			const dismissed = vi.fn();
			const result = vi.fn();
			ref.closed$.subscribe(closed);
			ref.dismissed$.subscribe(dismissed);
			ref.result$.subscribe(result);

			// Act
			ref.dismiss();

			// Assert
			expect(dialogElement()).toBeNull();
			expect(closed).toHaveBeenCalledExactlyOnceWith(undefined);
			expect(dismissed).toHaveBeenCalledOnce();
			expect(result).not.toHaveBeenCalled();
		});

		it.each<{ answer: string; canClose: () => boolean | Observable<boolean>; staysOpen: boolean }>([
			{ answer: 'true', canClose: () => true, staysOpen: false },
			{ answer: 'of(true)', canClose: () => of(true), staysOpen: false },
			{ answer: 'false', canClose: () => false, staysOpen: true },
			{ answer: 'of(false)', canClose: () => of(false), staysOpen: true },
			{ answer: 'EMPTY', canClose: () => EMPTY, staysOpen: true },
		])('should follow a canClose answering $answer', ({ canClose, staysOpen }) => {
			// Arrange
			const ref = open({ canClose });

			// Act
			ref.dismiss();

			// Assert
			expect(dialogElement() !== null).toBe(staysOpen);
		});

		it('should wait for an asynchronous answer before closing', () => {
			// Arrange
			const answer = new Subject<boolean>();
			const ref = open({ canClose: () => answer });

			// Act
			ref.dismiss();
			const openWhilePending = dialogElement() !== null;
			answer.next(true);

			// Assert
			expect(openWhilePending).toBe(true);
			expect(dialogElement()).toBeNull();
		});

		it('should give canClose the instance of the dialog component', () => {
			// Arrange
			const canClose = vi.fn((dialog: GardenDialogComponent) => dialog.readyToLeave);
			const ref = open({ canClose });
			ref.instance!.readyToLeave = false;

			// Act
			ref.dismiss();
			const openWhileNotReady = dialogElement() !== null;
			ref.instance!.readyToLeave = true;
			ref.dismiss();

			// Assert
			expect(openWhileNotReady).toBe(true);
			expect(dialogElement()).toBeNull();
			expect(canClose.mock.calls[0][0]).toBeInstanceOf(GardenDialogComponent);
		});

		it('should close when canClose throws', () => {
			// Arrange
			const ref = open({
				canClose: () => {
					throw new Error('Watering schedule unavailable');
				},
			});

			// Act
			ref.dismiss();

			// Assert
			expect(dialogElement()).toBeNull();
		});

		it('should ignore the call on an alert dialog, without asking canClose', () => {
			// Arrange
			const canClose = vi.fn(() => true);
			const ref = open({ alert: true, canClose });

			// Act
			ref.dismiss();

			// Assert
			expect(dialogElement()).not.toBeNull();
			expect(canClose).not.toHaveBeenCalled();
		});

		it('should ask canDismiss on a template dialog, which has no component instance for canClose', () => {
			// Arrange
			let allowed = false;
			const canClose = vi.fn(() => true);
			const ref = openTemplate({ canClose, canDismiss: () => allowed });

			// Act
			ref.dismiss();
			const openWhileRefused = dialogElement() !== null;
			allowed = true;
			ref.dismiss();

			// Assert
			expect(openWhileRefused).toBe(true);
			expect(dialogElement()).toBeNull();
			expect(canClose).not.toHaveBeenCalled();
		});
	});

	describe('close()', () => {
		it('should close with the result, even when canClose refuses', () => {
			// Arrange
			const ref = open({ canClose: () => false });
			const closed = vi.fn();
			const dismissed = vi.fn();
			const result = vi.fn();
			ref.closed$.subscribe(closed);
			ref.dismissed$.subscribe(dismissed);
			ref.result$.subscribe(result);

			// Act
			ref.close('Carrot');

			// Assert
			expect(dialogElement()).toBeNull();
			expect(closed).toHaveBeenCalledExactlyOnceWith('Carrot');
			expect(result).toHaveBeenCalledExactlyOnceWith('Carrot');
			expect(dismissed).not.toHaveBeenCalled();
		});
	});

	describe.each([
		{ trigger: 'Escape', act: () => pressEscape() },
		{ trigger: 'a backdrop click', act: () => clickBackdrop() },
	])('on $trigger', ({ act }) => {
		it('should dismiss the dialog', () => {
			// Arrange
			const ref = open();
			const dismissed = vi.fn();
			ref.dismissed$.subscribe(dismissed);

			// Act
			act();

			// Assert
			expect(dialogElement()).toBeNull();
			expect(dismissed).toHaveBeenCalledOnce();
		});

		it('should keep the dialog open when canClose refuses', () => {
			// Arrange
			const canClose = vi.fn(() => false);
			open({ canClose });

			// Act
			act();

			// Assert
			expect(dialogElement()).not.toBeNull();
			expect(canClose).toHaveBeenCalledOnce();
		});

		it('should do nothing when canCloseWithBackdrop is false, without asking canClose', () => {
			// Arrange
			const canClose = vi.fn(() => true);
			open({ canCloseWithBackdrop: false, canClose });

			// Act
			act();

			// Assert
			expect(dialogElement()).not.toBeNull();
			expect(canClose).not.toHaveBeenCalled();
		});

		it('should do nothing on an alert dialog', () => {
			// Arrange
			open({ alert: true });

			// Act
			act();

			// Assert
			expect(dialogElement()).not.toBeNull();
		});
	});

	it('should still dismiss through dismiss() when canCloseWithBackdrop is false', () => {
		// Arrange
		const ref = open({ canCloseWithBackdrop: false });

		// Act
		ref.dismiss();

		// Assert
		expect(dialogElement()).toBeNull();
	});

	it('should ignore an Escape key already handled inside the dialog', () => {
		// Arrange: a component of the dialog, such as an open select panel, handles Escape first
		open();
		const content = overlay().querySelector('lu-garden-dialog-test p');
		content?.addEventListener('keydown', (event) => event.preventDefault());

		// Act
		pressEscape(content);

		// Assert
		expect(dialogElement()).not.toBeNull();
	});

	it('should still close on Escape when the trigger that opened it is already destroyed', () => {
		// Arrange: a dropdown action is destroyed by the very click that opens the dialog
		const trigger = TestBed.createComponent(GardenTriggerComponent);
		const triggerDialogService = trigger.componentInstance.dialog;
		trigger.destroy();
		triggerDialogService.open({ content: GardenDialogComponent });
		TestBed.tick();

		// Act
		pressEscape();

		// Assert
		expect(dialogElement()).toBeNull();
	});
});
