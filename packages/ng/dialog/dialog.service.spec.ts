import { Overlay, OverlayContainer } from '@angular/cdk/overlay';
import { Location } from '@angular/common';
import { provideLocationMocks, SpyLocation } from '@angular/common/testing';
import { ChangeDetectionStrategy, Component, ErrorHandler, inject, TemplateRef, viewChild } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { LuTooltipTriggerDirective } from '@lucca-front/ng/tooltip';
import { EMPTY, Observable, of, Subject, throwError } from 'rxjs';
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

const wateringError = new Error('Watering schedule unavailable');

@Component({
	selector: 'lu-garden-template-host-test',
	template: '<ng-template #content><p>Vegetable patch</p></ng-template>',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class GardenTemplateHostComponent {
	readonly content = viewChild.required<TemplateRef<unknown>>('content');
}

@Component({
	selector: 'lu-garden-tooltip-dialog-test',
	template: '<button type="button" luTooltip="Water the leeks">Water</button>',
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class GardenTooltipDialogComponent {}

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

/** Dialog content that opens its own dialogs, through a trigger rendered inside it */
@Component({
	selector: 'lu-garden-shed-dialog-test',
	template: '<lu-garden-trigger-test />',
	imports: [GardenTriggerComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class GardenShedDialogComponent {
	readonly trigger = viewChild.required(GardenTriggerComponent);
}

type GardenDialogConfig = Omit<LuDialogConfig<GardenDialogComponent>, 'content'>;

/**
 * Stands in for the Web Animations API, missing from happy-dom: every element matching `selector` plays one closing animation, finished on demand.
 */
function mockClosingAnimations(selector = '.is-leaving'): { finish: () => Promise<void>; restore: () => void } {
	const original = Object.getOwnPropertyDescriptor(Element.prototype, 'getAnimations');
	let finishAnimation!: () => void;
	const finished = new Promise<void>((resolve) => (finishAnimation = resolve));
	Object.defineProperty(Element.prototype, 'getAnimations', {
		configurable: true,
		value: function (this: Element) {
			return this.matches(selector) ? [{ finished } as unknown as Animation] : [];
		},
	});
	return {
		finish: async () => {
			finishAnimation();
			await new Promise((resolve) => setTimeout(resolve));
		},
		restore: () => {
			if (original) {
				Object.defineProperty(Element.prototype, 'getAnimations', original);
			} else {
				delete (Element.prototype as Partial<Element>).getAnimations;
			}
		},
	};
}

describe(LuDialogService.name, () => {
	let service: LuDialogService;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers: [configureLuDialog(), provideLuDialog(), provideLocationMocks()] });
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

	function panel(): HTMLElement | null {
		return overlay().querySelector('.cdk-overlay-pane');
	}

	describe('config', () => {
		it.each<{ setting: string; config: GardenDialogConfig; classes: string[] }>([
			{ setting: 'nothing', config: {}, classes: ['dialog', 'mod-M'] },
			{ setting: 'a size', config: { size: 'L' }, classes: ['dialog', 'mod-L'] },
			{ setting: 'the drawer mode', config: { mode: 'drawer' }, classes: ['mod-drawer'] },
			{ setting: 'the drawer-from-bottom mode', config: { mode: 'drawer-from-bottom' }, classes: ['mod-drawer', 'mod-fromBottom'] },
			{ setting: 'the sheet mode', config: { mode: 'sheet' }, classes: ['mod-drawer', 'mod-fromBottom', 'mod-sheet'] },
			{ setting: 'the fancy mode', config: { mode: 'fancy' }, classes: ['mod-fancy'] },
			{ setting: 'surfaceDefault', config: { surfaceDefault: true }, classes: ['mod-surfaceDefault'] },
			{ setting: 'panelClasses', config: { panelClasses: ['garden-panel'] }, classes: ['garden-panel'] },
		])('should style the panel from $setting', ({ config, classes }) => {
			// Act
			open(config);

			// Assert
			expect([...(panel()?.classList ?? [])]).toEqual(expect.arrayContaining(classes));
		});

		it('should open a modal dialog with a backdrop by default', () => {
			// Act
			open();

			// Assert
			expect(overlay().querySelector('.dialog_backdrop')).not.toBeNull();
			expect(dialogElement()?.getAttribute('aria-modal')).toBe('true');
		});

		it('should open without a backdrop when modal is false', () => {
			// Act
			open({ modal: false });

			// Assert
			expect(overlay().querySelector('.dialog_backdrop')).toBeNull();
			expect(dialogElement()?.getAttribute('aria-modal')).toBe('false');
		});

		it('should give an alert dialog the alertdialog role', () => {
			// Act
			open({ alert: true });

			// Assert
			expect(dialogElement()?.getAttribute('role')).toBe('alertdialog');
		});
	});

	describe('modal', () => {
		let page: HTMLElement;

		/** The Tab stops the focus trap puts around the dialog */
		function focusTrapAnchors(): HTMLElement[] {
			return [...overlay().querySelectorAll<HTMLElement>('.cdk-focus-trap-anchor')];
		}

		beforeEach(() => {
			// The page content next to the overlay container
			page = document.createElement('main');
			document.body.append(page);
		});

		afterEach(() => page.remove());

		it('should hide the rest of the page from assistive technologies by default', () => {
			// Act
			open();
			TestBed.tick();

			// Assert
			expect(page.getAttribute('aria-hidden')).toBe('true');
		});

		it('should trap the focus by default', () => {
			// Act
			open();

			// Assert
			expect(focusTrapAnchors().length).toBeGreaterThan(0);
			expect(focusTrapAnchors().every((anchor) => anchor.getAttribute('tabindex') === '0')).toBe(true);
		});

		it('should leave the rest of the page to assistive technologies when modal is false', () => {
			// Act
			open({ modal: false });
			TestBed.tick();

			// Assert
			expect(page.hasAttribute('aria-hidden')).toBe(false);
		});

		it('should let the focus leave the dialog when modal is false', () => {
			// Act
			open({ modal: false });

			// Assert
			expect(focusTrapAnchors().some((anchor) => anchor.hasAttribute('tabindex'))).toBe(false);
		});

		it('should keep the class the dialog layout relies on when modal is false', () => {
			// Act
			open({ modal: false });

			// Assert
			expect(dialogElement()?.classList).toContain('cdk-dialog-container');
		});

		it('should still trap the focus of a dialog opened from a non-modal one', () => {
			// Arrange
			const shed = service.open({ content: GardenShedDialogComponent, modal: false });
			TestBed.tick();

			// Act
			shed.instance!.trigger().dialog.open({ content: GardenDialogComponent });
			TestBed.tick();

			// Assert
			const dialogs = overlay().querySelectorAll<HTMLElement>('[role="dialog"]');
			const anchors = [...dialogs[1].parentElement!.querySelectorAll<HTMLElement>('.cdk-focus-trap-anchor')];
			expect(anchors.length).toBeGreaterThan(0);
			expect(anchors.every((anchor) => anchor.getAttribute('tabindex') === '0')).toBe(true);
		});

		it('should still focus the dialog content when modal is false', () => {
			// Act
			open({ modal: false });
			TestBed.tick();

			// Assert
			expect(dialogElement()?.contains(document.activeElement)).toBe(true);
		});
	});

	describe('resize()', () => {
		it('should swap the size class of the panel', () => {
			// Arrange
			const ref = open({ size: 'S' });

			// Act
			ref.resize('XL');

			// Assert
			expect(panel()?.classList).toContain('mod-XL');
			expect(panel()?.classList).not.toContain('mod-S');
		});

		it('should replace the default size', () => {
			// Arrange
			const ref = open();

			// Act
			ref.resize('L');

			// Assert
			expect(panel()?.classList).toContain('mod-L');
			expect(panel()?.classList).not.toContain('mod-M');
		});
	});

	describe('on a browser history navigation', () => {
		function goBack(): void {
			(TestBed.inject(Location) as SpyLocation).simulateUrlPop('/garden');
		}

		it('should dismiss the dialog', () => {
			// Arrange
			const ref = open();
			const closed = vi.fn();
			const dismissed = vi.fn();
			ref.closed$.subscribe(closed);
			ref.dismissed$.subscribe(dismissed);

			// Act
			goBack();

			// Assert
			expect(dialogElement()).toBeNull();
			expect(closed).toHaveBeenCalledExactlyOnceWith(undefined);
			expect(dismissed).toHaveBeenCalledOnce();
		});

		it('should ignore a close coming after the navigation closed the dialog', () => {
			// Arrange
			const ref = open();
			goBack();

			// Act
			const close = () => ref.close('Carrot');

			// Assert
			expect(close).not.toThrow();
		});

		it('should keep the dialog open when closeOnNavigation is turned off, as routed dialogs do', () => {
			// Arrange
			open({ cdkConfigOverride: { closeOnNavigation: false } });

			// Act
			goBack();

			// Assert
			expect(dialogElement()).not.toBeNull();
		});
	});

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

		it.each<{ failure: string; canClose: () => boolean | Observable<boolean> }>([
			{
				failure: 'throws',
				canClose: () => {
					throw wateringError;
				},
			},
			{ failure: 'errors', canClose: () => throwError(() => wateringError) },
		])('should keep the dialog open and report the error when canClose $failure', ({ canClose }) => {
			// Arrange
			const handleError = vi.spyOn(ErrorHandler.prototype, 'handleError').mockImplementation(() => undefined);
			const ref = open({ canClose });

			// Act
			ref.dismiss();

			// Assert
			expect(dialogElement()).not.toBeNull();
			expect(handleError).toHaveBeenCalledExactlyOnceWith(wateringError);
			handleError.mockRestore();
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

	describe('with a closing animation', () => {
		let animations: ReturnType<typeof mockClosingAnimations>;

		afterEach(() => animations.restore());

		it('should keep the dialog until its closing animation is over', async () => {
			// Arrange
			animations = mockClosingAnimations();
			const ref = open();
			const closed = vi.fn();
			ref.closed$.subscribe(closed);

			// Act
			ref.close('Carrot');

			// Assert
			expect(panel()?.classList).toContain('is-leaving');
			expect(overlay().querySelector('.dialog_backdrop')?.classList).toContain('is-leaving');
			expect(dialogElement()).not.toBeNull();
			expect(closed).not.toHaveBeenCalled();

			await animations.finish();
			expect(dialogElement()).toBeNull();
			expect(closed).toHaveBeenCalledExactlyOnceWith('Carrot');
		});

		it('should wait for the backdrop animation too', async () => {
			// Arrange
			animations = mockClosingAnimations('.dialog_backdrop.is-leaving');
			const ref = open();

			// Act
			ref.dismiss();

			// Assert
			expect(dialogElement()).not.toBeNull();
			await animations.finish();
			expect(dialogElement()).toBeNull();
		});

		it('should not run canClose again while the dialog is closing', async () => {
			// Arrange
			animations = mockClosingAnimations();
			const canClose = vi.fn(() => true);
			const ref = open({ canClose });

			// Act
			ref.dismiss();
			pressEscape();
			clickBackdrop();
			ref.dismiss();
			await animations.finish();

			// Assert
			expect(canClose).toHaveBeenCalledOnce();
			expect(dialogElement()).toBeNull();
		});

		it('should not start closing when closePredicate refuses, and close once it allows it', async () => {
			// Arrange
			animations = mockClosingAnimations();
			let allowed = false;
			const ref = open({ cdkConfigOverride: { closePredicate: () => allowed } });

			// Act
			ref.close('Carrot');

			// Assert
			expect(panel()?.classList).not.toContain('is-leaving');
			allowed = true;
			ref.close('Leek');
			await animations.finish();
			expect(dialogElement()).toBeNull();
		});

		it('should stay open, ready to close again, when closePredicate refuses at the end of the animation', async () => {
			// Arrange
			animations = mockClosingAnimations();
			let allowed = true;
			const ref = open({ cdkConfigOverride: { closePredicate: () => allowed } });

			// Act
			ref.close('Carrot');
			allowed = false;
			await animations.finish();

			// Assert
			expect(dialogElement()).not.toBeNull();
			expect(panel()?.classList).not.toContain('is-leaving');
			allowed = true;
			ref.close('Leek');
			await animations.finish();
			expect(dialogElement()).toBeNull();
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

		it.each<{ failure: string; fail: () => Observable<boolean> }>([
			{
				failure: 'throws',
				fail: () => {
					throw wateringError;
				},
			},
			{ failure: 'errors', fail: () => throwError(() => wateringError) },
		])('should keep listening after canClose $failure', ({ fail }) => {
			// Arrange
			const handleError = vi.spyOn(ErrorHandler.prototype, 'handleError').mockImplementation(() => undefined);
			const canClose = vi.fn<() => boolean | Observable<boolean>>().mockImplementationOnce(fail).mockReturnValue(true);
			open({ canClose });

			// Act
			act();
			const openAfterFailure = dialogElement() !== null;
			act();

			// Assert
			expect(openAfterFailure).toBe(true);
			expect(dialogElement()).toBeNull();
			expect(handleError).toHaveBeenCalledExactlyOnceWith(wateringError);
			handleError.mockRestore();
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

	describe('with a tooltip trigger focused', () => {
		function focusTooltipTrigger(): HTMLElement | null {
			service.open({ content: GardenTooltipDialogComponent });
			TestBed.tick();
			const trigger = overlay().querySelector<HTMLElement>('lu-garden-tooltip-dialog-test button');
			trigger?.focus();
			tick(150);
			return trigger;
		}

		function tooltip(): HTMLElement | null {
			return overlay().querySelector('lu-tooltip-panel');
		}

		it('should only close the tooltip on Escape', fakeAsync(() => {
			// Arrange
			const trigger = focusTooltipTrigger();
			expect(tooltip()).not.toBeNull();

			// Act
			pressEscape(trigger);
			tick(150);

			// Assert
			expect(tooltip()).toBeNull();
			expect(dialogElement()).not.toBeNull();
		}));

		it('should dismiss the dialog on the next Escape', fakeAsync(() => {
			// Arrange
			const trigger = focusTooltipTrigger();
			pressEscape(trigger);
			tick(150);

			// Act
			pressEscape(trigger);
			tick(150);

			// Assert
			expect(dialogElement()).toBeNull();
		}));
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

	describe('opened from a popover', () => {
		let popoverTrigger: HTMLButtonElement;
		let popover: HTMLElement;
		let popoverButton: HTMLButtonElement;

		beforeEach(() => {
			// The markup a popover2 trigger and its content leave in the page
			popoverTrigger = document.createElement('button');
			popoverTrigger.setAttribute('aria-controls', 'popover-content-garden');
			popover = document.createElement('lu-popover-content');
			popover.id = 'popover-content-garden';
			popoverButton = document.createElement('button');
			popover.append(popoverButton);
			document.body.append(popoverTrigger, popover);
			popoverButton.focus();
		});

		afterEach(() => {
			popoverTrigger.remove();
			popover.remove();
		});

		it('should give the focus back to the trigger of the popover once the popover has closed', () => {
			// Arrange
			const ref = open();
			popover.remove();

			// Act
			ref.dismiss();
			TestBed.tick();

			// Assert
			expect(document.activeElement).toBe(popoverTrigger);
		});

		it('should give the focus back to the element of the popover while the popover is still open', () => {
			// Arrange
			const ref = open();

			// Act
			ref.dismiss();
			TestBed.tick();

			// Assert
			expect(document.activeElement).toBe(popoverButton);
		});
	});

	describe('page scroll', () => {
		// happy-dom lays nothing out: the height of the page is set by each test
		let pageHeight = 0;

		beforeEach(() => {
			pageHeight = 0;
			Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, get: () => pageHeight });
		});

		afterEach(() => {
			Reflect.deleteProperty(document.documentElement, 'scrollHeight');
			document.documentElement.classList.remove('cdk-global-scrollblock');
		});

		function isPageScrollLocked(): boolean {
			return document.documentElement.classList.contains('cdk-global-scrollblock');
		}

		it('should lock the page scroll once the page overflows after the opening, as with a dialog opened by a route', () => {
			// Arrange: nothing overflows yet when the dialog is attached
			service.open({ content: GardenDialogComponent });
			expect(isPageScrollLocked()).toBe(false);

			// Act
			pageHeight = 5000;
			TestBed.tick();

			// Assert
			expect(isPageScrollLocked()).toBe(true);
		});

		it('should release the page scroll once the dialog is dismissed', () => {
			// Arrange
			pageHeight = 5000;
			const ref = open();
			expect(isPageScrollLocked()).toBe(true);

			// Act
			ref.dismiss();
			TestBed.tick();

			// Assert
			expect(isPageScrollLocked()).toBe(false);
		});

		it('should follow the scroll strategy given in cdkConfigOverride', () => {
			// Arrange
			pageHeight = 5000;

			// Act
			open({ cdkConfigOverride: { scrollStrategy: TestBed.inject(Overlay).scrollStrategies.noop() } });

			// Assert
			expect(isPageScrollLocked()).toBe(false);
		});

		it.each<{ closing: string; close: (ref: LuDialogRef<GardenDialogComponent>) => void }>([
			{ closing: 'dismissed', close: (ref) => ref.dismiss() },
			{ closing: 'closed', close: (ref) => ref.close('Carrot') },
		])('should release the page scroll when the dialog is $closing before the next render', ({ close }) => {
			// Arrange
			pageHeight = 5000;
			const ref = service.open({ content: GardenDialogComponent });

			// Act
			close(ref);
			TestBed.tick();

			// Assert
			expect(dialogElement()).toBeNull();
			expect(isPageScrollLocked()).toBe(false);
		});
	});
});
