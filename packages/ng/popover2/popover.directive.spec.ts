import { InteractivityChecker } from '@angular/cdk/a11y';
import { ConnectionPositionPair, FlexibleConnectedPositionStrategy, Overlay, OverlayContainer, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { ChangeDetectionStrategy, Component, ElementRef, input, TemplateRef, Type, viewChild, ViewEncapsulation } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { PopoverDirective, PopoverPosition } from './popover.directive';

@Component({
	selector: 'lu-popover-test-content',
	template: 'Component content',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class PopoverTestContentComponent {}

@Component({
	selector: 'lu-popover-test-initial-target',
	template: '<h2 tabindex="-1" cdkFocusInitial>Title</h2>',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class PopoverTestInitialTargetComponent {}

@Component({
	selector: 'lu-popover-test',
	imports: [PopoverDirective],
	template: `
		<button
			#triggerButton
			type="button"
			[luPopover2]="useComponent() ? contentComponent : withContent() ? contentTpl : undefined"
			[luPopoverTrigger]="trigger()"
			[luPopoverDisabled]="disabled()"
			[luPopoverNoCloseButton]="noCloseButton()"
			[luPopoverPosition]="position()"
			[customPositions]="customPositions()"
			[luPopoverOpenDelay]="openDelay()"
			[luPopoverCloseDelay]="closeDelay()"
			[luPopoverMaxBlockSize]="maxBlockSize()"
			[luPopoverIgnoredOutsidePointerTargets]="ignoreExternal() ? external : null"
			(luPopoverOpened)="openedCount = openedCount + 1"
			(luPopoverClosed)="closedCount = closedCount + 1"
		>
			Trigger
		</button>
		<button #external type="button">External control</button>
		<div #outside>Outside</div>
		<ng-template #contentTpl>Template content</ng-template>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class PopoverTestComponent {
	readonly trigger = input<'click' | 'click+hover' | 'hover+focus'>('click');
	readonly disabled = input(false);
	readonly noCloseButton = input(false);
	readonly withContent = input(true);
	readonly useComponent = input(false);
	readonly position = input<PopoverPosition | null>(null);
	readonly customPositions = input<ConnectionPositionPair[] | null>(null);
	readonly openDelay = input(300);
	readonly closeDelay = input(100);
	readonly maxBlockSize = input<string | null>(null);
	readonly ignoreExternal = input(false);

	readonly contentTpl = viewChild.required<TemplateRef<unknown>>('contentTpl');
	readonly triggerRef = viewChild.required<ElementRef<HTMLButtonElement>>('triggerButton');
	readonly externalRef = viewChild.required<ElementRef<HTMLButtonElement>>('external');
	readonly outsideRef = viewChild.required<ElementRef<HTMLDivElement>>('outside');

	readonly contentComponent: Type<unknown> = PopoverTestContentComponent;

	openedCount = 0;
	closedCount = 0;
}

@Component({
	selector: 'lu-popover-shadow-dom-test',
	imports: [PopoverDirective],
	template: `
		<button #triggerButton type="button" [luPopover2]="contentTpl">Trigger</button>
		<ng-template #contentTpl>Template content</ng-template>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.ShadowDom,
})
class PopoverShadowDomTestComponent {
	readonly triggerRef = viewChild.required<ElementRef<HTMLButtonElement>>('triggerButton');
}

describe(PopoverDirective.name, () => {
	let fixture: ComponentFixture<PopoverTestComponent>;
	let host: PopoverTestComponent;
	let directive: PopoverDirective;
	let triggerElement: HTMLButtonElement;
	let overlayContainer: HTMLElement;

	const setup = (inputs: Partial<Record<keyof PopoverTestComponent, unknown>> = {}) => {
		Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
		fixture.detectChanges();
		triggerElement = host.triggerRef().nativeElement;
		directive = fixture.debugElement.query(By.directive(PopoverDirective)).injector.get(PopoverDirective);
	};

	const getPopover = () => overlayContainer.querySelector<HTMLElement>('lu-popover-content');
	const getCloseButton = () => overlayContainer.querySelector<HTMLButtonElement>('.popover-close');

	/** Mimics a real pointer interaction, which the CDK outside-click dispatcher listens to. */
	const pointerClick = (target: HTMLElement) => {
		target.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
	};

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [PopoverTestComponent],
		});

		fixture = TestBed.createComponent(PopoverTestComponent);
		host = fixture.componentInstance;
		overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();
		// happy-dom has no layout: without this, the CDK considers every element as hidden, thus non-focusable
		vi.spyOn(TestBed.inject(InteractivityChecker), 'isVisible').mockReturnValue(true);
	});

	afterEach(() => {
		overlayContainer.remove();
		vi.restoreAllMocks();
	});

	describe('accessibility attributes', () => {
		it('should set aria-expanded to false when closed', () => {
			// Act
			setup();
			// Assert
			expect(triggerElement.getAttribute('aria-expanded')).toBe('false');
		});

		it('should set aria-expanded to true when opened', () => {
			// Arrange
			setup();
			// Act
			triggerElement.click();
			fixture.detectChanges();
			// Assert
			expect(triggerElement.getAttribute('aria-expanded')).toBe('true');
		});

		it('should point aria-controls to the popover content id', () => {
			// Arrange
			setup();
			// Act
			triggerElement.click();
			fixture.detectChanges();
			// Assert
			expect(triggerElement.getAttribute('aria-controls')).toMatch(/^popover-content-\d+$/);
			expect(getPopover()?.id).toBe(triggerElement.getAttribute('aria-controls'));
		});

		it('should not set aria-controls before the popover is opened', () => {
			// Act
			setup();
			// Assert
			expect(triggerElement.hasAttribute('aria-controls')).toBe(false);
		});

		it('should remove aria-controls once the popover is closed', () => {
			// Arrange
			setup();
			triggerElement.click();
			fixture.detectChanges();
			// Act
			directive.close();
			fixture.detectChanges();
			// Assert
			expect(getPopover()).toBeNull();
			expect(triggerElement.hasAttribute('aria-controls')).toBe(false);
		});
	});

	describe('click trigger', () => {
		it('should open the popover with its template content on click', () => {
			// Arrange
			setup();
			// Act
			triggerElement.click();
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(true);
			expect(getPopover()?.textContent).toContain('Template content');
			expect(host.openedCount).toBe(1);
		});

		it('should render a component given as content', () => {
			// Arrange
			setup({ useComponent: true });
			// Act
			triggerElement.click();
			fixture.detectChanges();
			// Assert
			expect(getPopover()?.textContent).toContain('Component content');
		});

		it('should close the popover on a second click', () => {
			// Arrange
			setup();
			pointerClick(triggerElement);
			fixture.detectChanges();
			// Act
			pointerClick(triggerElement);
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
			expect(getPopover()).toBeNull();
			expect(host.openedCount).toBe(1);
			expect(host.closedCount).toBe(1);
		});

		it('should not open when disabled', () => {
			// Arrange
			setup({ disabled: true });
			// Act
			triggerElement.click();
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
			expect(getPopover()).toBeNull();
			expect(host.openedCount).toBe(0);
		});

		it('should not open without content', () => {
			// Arrange
			setup({ withContent: false });
			// Act
			triggerElement.click();
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
			expect(getPopover()).toBeNull();
		});

		it('should not open on mouseenter', fakeAsync(() => {
			// Arrange
			setup();
			// Act
			triggerElement.dispatchEvent(new MouseEvent('mouseenter'));
			tick(1000);
			// Assert
			expect(directive.opened()).toBe(false);
		}));
	});

	describe('closing', () => {
		beforeEach(() => {
			setup();
			triggerElement.click();
			fixture.detectChanges();
		});

		it('should close and focus the trigger back when clicking the close button', () => {
			// Act
			getCloseButton()!.click();
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
			expect(getPopover()).toBeNull();
			expect(document.activeElement).toBe(triggerElement);
			expect(host.closedCount).toBe(1);
		});

		it('should leave the focus where it is when it has left the popover before closing', () => {
			// Arrange — e.g. a dialog opened from the popover took the focus
			host.externalRef().nativeElement.focus();
			// Act
			directive.close();
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
			expect(document.activeElement).toBe(host.externalRef().nativeElement);
		});

		it('should close on Escape', () => {
			// Act — CDK's keyboard dispatcher, which routes Escape to the topmost overlay, listens on `body`
			document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
			expect(getPopover()).toBeNull();
		});

		it('should close when calling close()', () => {
			// Act
			directive.close();
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
			expect(host.closedCount).toBe(1);
		});

		it('should close on a pointer interaction outside the popover', () => {
			// Act
			pointerClick(host.outsideRef().nativeElement);
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
			expect(getPopover()).toBeNull();
		});

		it('should stay open on a pointer interaction inside the popover', () => {
			// Act
			pointerClick(overlayContainer.querySelector<HTMLElement>('.popover-content')!);
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(true);
		});

		it('should close when the host is destroyed', () => {
			// Act
			fixture.destroy();
			// Assert
			expect(getPopover()).toBeNull();
		});
	});

	describe('overlays stacked above the popover', () => {
		// Anything the popover's own content opens — a select panel, a dialog, a date picker — lands in the
		// overlay container above the popover, i.e. outside its element. Dismissing it is that overlay's
		// own business; it must not take the popover (and the content owning it) down with it.
		let stackedOverlay: OverlayRef;

		beforeEach(() => {
			setup();
			triggerElement.click();
			fixture.detectChanges();
			stackedOverlay = TestBed.inject(Overlay).create({ hasBackdrop: true });
			stackedOverlay.attach(new ComponentPortal(PopoverTestContentComponent));
			fixture.detectChanges();
		});

		afterEach(() => stackedOverlay.dispose());

		it('should stay open on a pointer interaction inside an overlay stacked above it', () => {
			// Act
			pointerClick(stackedOverlay.overlayElement);
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(true);
		});

		it('should stay open on a pointer interaction on the backdrop of an overlay stacked above it', () => {
			// Act
			pointerClick(stackedOverlay.backdropElement!);
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(true);
		});

		it('should leave Escape to the overlay stacked above it', () => {
			// Arrange
			const keydowns: KeyboardEvent[] = [];
			stackedOverlay.keydownEvents().subscribe((event) => keydowns.push(event));
			// Act
			document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
			fixture.detectChanges();
			// Assert
			expect(keydowns).toHaveLength(1);
			expect(directive.opened()).toBe(true);
		});

		it('should close on a pointer interaction outside every overlay', () => {
			// Act
			pointerClick(host.outsideRef().nativeElement);
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
		});
	});

	describe('luPopoverIgnoredOutsidePointerTargets', () => {
		it('should close on a pointer interaction on an external control by default', () => {
			// Arrange
			setup();
			triggerElement.click();
			fixture.detectChanges();
			// Act
			pointerClick(host.externalRef().nativeElement);
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(false);
		});

		it('should stay open on a pointer interaction on an ignored external control', () => {
			// Arrange
			setup({ ignoreExternal: true });
			triggerElement.click();
			fixture.detectChanges();
			// Act
			pointerClick(host.externalRef().nativeElement);
			fixture.detectChanges();
			// Assert
			expect(directive.opened()).toBe(true);
		});
	});

	describe('popover content options', () => {
		it('should display a close button by default', () => {
			// Arrange
			setup();
			// Act
			triggerElement.click();
			fixture.detectChanges();
			// Assert
			expect(getCloseButton()).not.toBeNull();
		});

		it('should not display a close button with luPopoverNoCloseButton', () => {
			// Arrange
			setup({ noCloseButton: true });
			// Act
			triggerElement.click();
			fixture.detectChanges();
			// Assert
			expect(getCloseButton()).toBeNull();
		});

		it('should apply luPopoverMaxBlockSize to the popover', () => {
			// Arrange
			setup({ maxBlockSize: '200px' });
			// Act
			triggerElement.click();
			fixture.detectChanges();
			// Assert
			expect(overlayContainer.querySelector<HTMLElement>('.popover')!.style.getPropertyValue('--components-popover-content-maxBlockSize')).toBe('200px');
		});
	});

	describe('positions', () => {
		const positionsOf = (spy: ReturnType<typeof vi.spyOn>) => spy.mock.calls[0][0] as ConnectionPositionPair[];

		it('should prefer the above position, then its opposite, then the remaining ones by default', () => {
			// Arrange
			const withPositions = vi.spyOn(FlexibleConnectedPositionStrategy.prototype, 'withPositions');
			setup();
			// Act
			triggerElement.click();
			// Assert
			expect(positionsOf(withPositions)).toEqual([directive.positionPairs.above, directive.positionPairs.below, directive.positionPairs.before, directive.positionPairs.after]);
		});

		it('should prefer the luPopoverPosition, then its opposite, then the remaining ones', () => {
			// Arrange
			const withPositions = vi.spyOn(FlexibleConnectedPositionStrategy.prototype, 'withPositions');
			setup({ position: 'after' });
			// Act
			triggerElement.click();
			// Assert
			expect(positionsOf(withPositions)).toEqual([directive.positionPairs.after, directive.positionPairs.before, directive.positionPairs.above, directive.positionPairs.below]);
		});

		it('should use customPositions when provided', () => {
			// Arrange
			const withPositions = vi.spyOn(FlexibleConnectedPositionStrategy.prototype, 'withPositions');
			const customPositions = [new ConnectionPositionPair({ originX: 'start', originY: 'bottom' }, { overlayX: 'start', overlayY: 'top' })];
			setup({ customPositions });
			// Act
			triggerElement.click();
			// Assert
			expect(positionsOf(withPositions)).toEqual(customPositions);
		});
	});

	describe('hover trigger', () => {
		it('should open after the open delay on mouseenter', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'click+hover' });
			// Act
			triggerElement.dispatchEvent(new MouseEvent('mouseenter'));
			tick(299);
			const openedBeforeDelay = directive.opened();
			tick(1);
			// Assert
			expect(openedBeforeDelay).toBe(false);
			expect(directive.opened()).toBe(true);
		}));

		it('should close after the close delay on mouseleave', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'click+hover' });
			triggerElement.dispatchEvent(new MouseEvent('mouseenter'));
			tick(300);
			// Act
			triggerElement.dispatchEvent(new MouseEvent('mouseleave'));
			tick(99);
			const openedBeforeDelay = directive.opened();
			tick(1);
			// Assert
			expect(openedBeforeDelay).toBe(true);
			expect(directive.opened()).toBe(false);
		}));

		it('should use custom open and close delays', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'click+hover', openDelay: 50, closeDelay: 20 });
			// Act
			triggerElement.dispatchEvent(new MouseEvent('mouseenter'));
			tick(50);
			const openedAfterOpenDelay = directive.opened();
			triggerElement.dispatchEvent(new MouseEvent('mouseleave'));
			tick(20);
			// Assert
			expect(openedAfterOpenDelay).toBe(true);
			expect(directive.opened()).toBe(false);
		}));

		it('should not open when the pointer leaves before the open delay', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'click+hover' });
			// Act
			triggerElement.dispatchEvent(new MouseEvent('mouseenter'));
			tick(100);
			triggerElement.dispatchEvent(new MouseEvent('mouseleave'));
			tick(1000);
			// Assert
			expect(directive.opened()).toBe(false);
		}));

		it('should stay open when the pointer moves from the trigger to the popover', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'click+hover' });
			triggerElement.dispatchEvent(new MouseEvent('mouseenter'));
			tick(300);
			fixture.detectChanges();
			// Act
			triggerElement.dispatchEvent(new MouseEvent('mouseleave'));
			tick(50);
			getPopover()!.dispatchEvent(new MouseEvent('mouseenter'));
			tick(1000);
			// Assert
			expect(directive.opened()).toBe(true);
		}));

		it('should close after the close delay when the pointer leaves the popover', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'click+hover' });
			triggerElement.dispatchEvent(new MouseEvent('mouseenter'));
			tick(300);
			fixture.detectChanges();
			// Act
			getPopover()!.dispatchEvent(new MouseEvent('mouseleave'));
			tick(100);
			// Assert
			expect(directive.opened()).toBe(false);
		}));

		it('should not close on mouseleave when opened by a click', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'click+hover' });
			triggerElement.click();
			// Act
			triggerElement.dispatchEvent(new MouseEvent('mouseleave'));
			tick(1000);
			// Assert
			expect(directive.opened()).toBe(true);
		}));

		it('should stay closed when the close button is clicked right after a mouseenter on the popover', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'click+hover' });
			triggerElement.click();
			fixture.detectChanges();
			// Act
			getPopover()!.dispatchEvent(new MouseEvent('mouseenter'));
			getCloseButton()!.click();
			tick(1000);
			// Assert
			expect(directive.opened()).toBe(false);
		}));

		it('should stay closed when close() is called right after a mouseenter on the popover', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'click+hover' });
			triggerElement.click();
			fixture.detectChanges();
			// Act
			getPopover()!.dispatchEvent(new MouseEvent('mouseenter'));
			directive.close();
			tick(1000);
			// Assert
			expect(directive.opened()).toBe(false);
		}));
	});

	describe('focus trigger', () => {
		it('should open after the open delay on focus', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus' });
			// Act
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(300);
			// Assert
			expect(directive.opened()).toBe(true);
		}));

		it('should not open on focus with the click trigger', fakeAsync(() => {
			// Arrange
			setup();
			// Act
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(1000);
			// Assert
			expect(directive.opened()).toBe(false);
		}));

		it('should add a screen reader description to the trigger when opened on focus', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus' });
			// Act
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(300);
			// Assert
			const description = triggerElement.querySelector('.pr-u-mask');
			expect(description?.textContent).toBe('(Tab key to enter panel.)');
		}));

		it('should remove the screen reader description on close', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus' });
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(300);
			// Act
			directive.close();
			// Assert
			expect(triggerElement.querySelector('.pr-u-mask')).toBeNull();
		}));

		it('should describe the trigger with the panel content when it has nothing focusable', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus', noCloseButton: true });
			triggerElement.setAttribute('aria-describedby', 'app-description');
			// Act
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(300);
			// Assert
			expect(triggerElement.getAttribute('aria-describedby')).toBe(`app-description ${getPopover()?.id}`);
			expect(triggerElement.querySelector('.pr-u-mask')).toBeNull();
			// Act
			directive.close();
			// Assert
			expect(triggerElement.getAttribute('aria-describedby')).toBe('app-description');
		}));

		it('should not describe the trigger with the panel content when it can be entered', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus' });
			// Act
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(300);
			// Assert
			expect(triggerElement.hasAttribute('aria-describedby')).toBe(false);
		}));

		it('should not describe the trigger with the panel content when its initial target is only focusable', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus', noCloseButton: true });
			directive.content.set(PopoverTestInitialTargetComponent);
			// Act
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(300);
			// Assert
			expect(triggerElement.hasAttribute('aria-describedby')).toBe(false);
			expect(triggerElement.querySelector('.pr-u-mask')).not.toBeNull();
		}));

		it('should close on Shift+Tab from the trigger', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus' });
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(300);
			// Act
			triggerElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }));
			// Assert
			expect(directive.opened()).toBe(false);
		}));

		it('should not open on click', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus' });
			// Act: Enter and Space on a button fire a click as well
			triggerElement.click();
			tick(1000);
			// Assert
			expect(directive.opened()).toBe(false);
		}));

		it('should not close on click when opened on focus', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus' });
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(300);
			// Act
			triggerElement.click();
			tick(1000);
			// Assert
			expect(directive.opened()).toBe(true);
		}));

		it('should not close on Shift+Tab with the click trigger', () => {
			// Arrange
			setup();
			triggerElement.click();
			// Act
			triggerElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }));
			// Assert
			expect(directive.opened()).toBe(true);
		});
	});

	describe('keyboard navigation', () => {
		const pressTab = () => {
			const event = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
			triggerElement.dispatchEvent(event);
			return event;
		};

		it('should leave the Tab key alone and close when the panel has nothing focusable', fakeAsync(() => {
			// Arrange
			setup({ trigger: 'hover+focus', noCloseButton: true });
			triggerElement.dispatchEvent(new FocusEvent('focus'));
			tick(300);
			// Act
			const event = pressTab();
			// Assert
			expect(event.defaultPrevented).toBe(false);
			expect(directive.opened()).toBe(false);
		}));

		it('should leave the Tab key alone and stay open with the click trigger when the panel has nothing focusable', () => {
			// Arrange
			setup({ noCloseButton: true });
			triggerElement.click();
			fixture.detectChanges();
			// Act
			const event = pressTab();
			// Assert
			expect(event.defaultPrevented).toBe(false);
			expect(directive.opened()).toBe(true);
		});

		it('should take over the Tab key when opened', () => {
			// Arrange
			setup();
			triggerElement.click();
			fixture.detectChanges();
			const event = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
			// Act
			triggerElement.dispatchEvent(event);
			// Assert
			expect(event.defaultPrevented).toBe(true);
		});

		it('should let the default Tab behavior happen when closed', () => {
			// Arrange
			setup();
			const event = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
			// Act
			triggerElement.dispatchEvent(event);
			// Assert
			expect(event.defaultPrevented).toBe(false);
		});
	});

	describe('inside a shadow root', () => {
		/**
		 * Mimics a real pointer interaction inside a shadow root. Browsers retarget `event.target` to the shadow host
		 * for listeners outside of it (such as the CDK outside-click dispatcher), while `composedPath()` keeps the
		 * actual target. happy-dom does not retarget, so the retargeted `target` is simulated here.
		 */
		const shadowPointerClick = (target: HTMLElement, shadowHost: HTMLElement) => {
			target.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
			const click = new MouseEvent('click', { bubbles: true, composed: true });
			Object.defineProperty(click, 'target', { get: () => shadowHost });
			target.dispatchEvent(click);
		};

		it('should close the popover on a second click on the trigger', () => {
			// Arrange
			const shadowFixture = TestBed.createComponent(PopoverShadowDomTestComponent);
			shadowFixture.detectChanges();
			const shadowTrigger = shadowFixture.componentInstance.triggerRef().nativeElement;
			const shadowDirective = shadowFixture.debugElement.query(By.directive(PopoverDirective)).injector.get(PopoverDirective);
			const shadowHost = shadowFixture.nativeElement as HTMLElement;
			shadowPointerClick(shadowTrigger, shadowHost);
			shadowFixture.detectChanges();
			// Act
			shadowPointerClick(shadowTrigger, shadowHost);
			shadowFixture.detectChanges();
			// Assert
			expect(shadowDirective.opened()).toBe(false);
			expect(getPopover()).toBeNull();
		});
	});
});
