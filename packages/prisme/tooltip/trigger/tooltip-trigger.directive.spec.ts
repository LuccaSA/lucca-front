import { Overlay, OverlayContainer, OverlayPositionBuilder, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { Location } from '@angular/common';
import { provideLocationMocks, SpyLocation } from '@angular/common/testing';
import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, inject, OnInit, signal, ViewChild, ViewContainerRef } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { By, DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { config } from 'rxjs';
import { TooltipPosition } from './tooltip-position';
import { LuTooltipAnchorRef, LuTooltipTriggerDirective } from './tooltip-trigger.directive';

@Component({
	selector: 'lu-tooltip-late-host',
	template: `<span luTooltip="Late tooltip">Late</span>`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class LateHostComponent {}

/**
 * Creates the tooltip while the after-render hooks are running, which adds its sequence to the set
 * the runner is currently iterating: the sequence then starts at a later phase, with no value piped
 * from the phases that were already over.
 */
@Component({
	selector: 'lu-tooltip-late-creator',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class LateCreatorComponent {
	readonly #viewContainerRef = inject(ViewContainerRef);

	constructor() {
		afterNextRender({
			write: () => {
				const ref = this.#viewContainerRef.createComponent(LateHostComponent);
				ref.changeDetectorRef.detectChanges();
			},
		});
	}
}

describe(LuTooltipTriggerDirective.name, () => {
	it('destroys a tooltip created while the after-render hooks were running', async () => {
		const fixture = TestBed.createComponent(LateCreatorComponent);
		await fixture.whenStable();
		await fixture.whenStable();

		expect(() => fixture.destroy()).not.toThrow();
	});
});

/**
 * A button (the delegate) wrapping a span that carries the directive and delegates to it, so
 * that "hover/focus the delegate" and "hover/focus the tooltipped element itself" can be
 * exercised as two different targets, the way a real ellipsis-inside-a-focusable-ancestor case
 * (chip, filter pill, sortable column header…) does.
 */
@Component({
	selector: 'lu-tooltip-delegate-host',
	template: `
		<button #delegate type="button">
			<span #inner luTooltip="Tip" [luTooltipTriggerAnchor]="triggerAnchor()">Text</span>
		</button>
	`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DelegateHostComponent implements OnInit {
	@ViewChild('delegate', { static: true }) delegateRef!: ElementRef<HTMLElement>;
	@ViewChild('inner', { static: true }) innerRef!: ElementRef<HTMLElement>;

	readonly triggerAnchor = signal<HTMLElement | null>(null);

	ngOnInit(): void {
		this.triggerAnchor.set(this.delegateRef.nativeElement);
	}
}

@Component({
	selector: 'lu-tooltip-plain-host',
	template: `<span luTooltip="Tip">Text</span>`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class PlainHostComponent {}

@Component({
	selector: 'lu-tooltip-disabled-host',
	template: `<button #button type="button" luTooltip="Tip" [attr.disabled]="disabledAttribute()">Text</button>`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DisabledHostComponent {
	@ViewChild('button', { static: true }) buttonRef!: ElementRef<HTMLButtonElement>;

	readonly disabled = signal(false);

	/**
	 * A browser blurs a focused element as soon as a binding disables it, inside the render.
	 * happy-dom does not, so the binding does it itself.
	 */
	disabledAttribute(): '' | null {
		if (!this.disabled()) {
			return null;
		}
		this.buttonRef.nativeElement.blur();
		return '';
	}
}

/** A trigger whose label is optional, like a calendar day without a label */
@Component({
	selector: 'lu-tooltip-unlabelled-host',
	template: `<button type="button" luTooltip="">10</button>`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class UnlabelledHostComponent {}

/** Stands for a dialog, a popover or a dropdown panel around the trigger */
@Component({
	selector: 'lu-tooltip-surrounding-overlay',
	template: '<p>Vegetable patch</p>',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class SurroundingOverlayComponent {}

function directiveOf(fixture: ComponentFixture<unknown>): LuTooltipTriggerDirective {
	return fixture.debugElement.query(By.directive(LuTooltipTriggerDirective)).injector.get(LuTooltipTriggerDirective);
}

describe(`${LuTooltipTriggerDirective.name}: delegated trigger`, () => {
	let fixture: ComponentFixture<DelegateHostComponent>;
	let directive: LuTooltipTriggerDirective;

	beforeEach(() => {
		fixture = TestBed.createComponent(DelegateHostComponent);
		fixture.detectChanges();
		fixture.detectChanges();
		directive = directiveOf(fixture);
	});

	afterEach(() => {
		TestBed.inject(OverlayContainer).getContainerElement().remove();
	});

	it('opens on delegate mouseenter and closes on delegate mouseleave', fakeAsync(() => {
		fixture.componentInstance.delegateRef.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);

		fixture.componentInstance.delegateRef.nativeElement.dispatchEvent(new MouseEvent('mouseleave'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(false);
	}));

	it('stays open when the pointer leaves the tooltipped element but is still within the delegate', fakeAsync(() => {
		fixture.componentInstance.delegateRef.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);

		// A real pointer move from the inner span to padding still inside the delegate button fires
		// a mouseleave on the span (its own, smaller bounds were exited) without one firing on the
		// delegate (the pointer never left it). Since listeners now live on the resolved trigger only
		// (the delegate here), this must be a no-op instead of closing the tooltip.
		fixture.componentInstance.innerRef.nativeElement.dispatchEvent(new MouseEvent('mouseleave'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);
	}));

	it('opens on delegate focus and closes on delegate blur', fakeAsync(() => {
		fixture.componentInstance.delegateRef.nativeElement.focus();
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);

		fixture.componentInstance.delegateRef.nativeElement.dispatchEvent(new FocusEvent('blur'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(false);
	}));

	it('dismisses on Escape dispatched at the delegate', fakeAsync(() => {
		fixture.componentInstance.delegateRef.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);

		fixture.componentInstance.delegateRef.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(false);
	}));

	it('does not put the tooltipped element itself in the tab order', () => {
		expect(fixture.componentInstance.innerRef.nativeElement.hasAttribute('tabindex')).toBe(false);
	});

	it('stops reacting to the previous delegate once the delegate trigger input changes', fakeAsync(() => {
		// in the document: the tooltip does not open for a detached trigger
		const otherDelegate = document.body.appendChild(document.createElement('button'));
		onTestFinished(() => otherDelegate.remove());

		fixture.componentInstance.triggerAnchor.set(otherDelegate);
		fixture.detectChanges();
		tick();

		fixture.componentInstance.delegateRef.nativeElement.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBeFalsy();

		otherDelegate.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);
	}));
});

describe(`${LuTooltipTriggerDirective.name}: without a delegated trigger`, () => {
	afterEach(() => {
		TestBed.inject(OverlayContainer).getContainerElement().remove();
	});

	it('makes the tooltipped element itself focusable and drives open/close from its own events', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;

		expect(host.getAttribute('tabindex')).toBe('0');

		host.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);

		host.dispatchEvent(new MouseEvent('mouseleave'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(false);
	}));
});

describe(`${LuTooltipTriggerDirective.name}: Escape inside an overlay`, () => {
	// The CDK hands Escape to the topmost overlay listening to it, from a listener on the body
	let surroundingOverlay: OverlayRef;
	const escapesReceived = vi.fn();

	beforeEach(() => {
		surroundingOverlay = TestBed.inject(Overlay).create();
		surroundingOverlay.attach(new ComponentPortal(SurroundingOverlayComponent));
		surroundingOverlay.keydownEvents().subscribe((event) => {
			if (event.key === 'Escape') {
				escapesReceived();
			}
		});
	});

	afterEach(() => {
		surroundingOverlay.dispose();
		escapesReceived.mockReset();
		TestBed.inject(OverlayContainer).getContainerElement().remove();
	});

	it('closes on Escape without closing the overlay around it', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;
		host.focus();
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);

		pressEscape(host);

		expect(directive.overlayRef?.hasAttached()).toBe(false);
		expect(escapesReceived).not.toHaveBeenCalled();
	}));

	it('lets the next Escape close the overlay around it once the tooltip is closed', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;
		host.focus();
		tick(150);
		pressEscape(host);

		pressEscape(host);

		expect(escapesReceived).toHaveBeenCalledOnce();
	}));

	it('lets Escape close the overlay around it when no tooltip is displayed', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;

		pressEscape(host);

		expect(escapesReceived).toHaveBeenCalledOnce();
	}));

	it('lets Escape close the overlay around it when the tooltip only describes its trigger', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;
		focusWithoutShowingIt(host);

		pressEscape(host);

		expect(escapesReceived).toHaveBeenCalledOnce();
	}));

	it('lets Escape close the overlay around it when the tooltip has no content to display', fakeAsync(() => {
		const fixture = TestBed.createComponent(UnlabelledHostComponent);
		fixture.detectChanges();
		const host = fixture.nativeElement.querySelector('button') as HTMLElement;
		host.focus();
		tick(150);

		pressEscape(host);

		expect(escapesReceived).toHaveBeenCalledOnce();
	}));
});

describe(`${LuTooltipTriggerDirective.name}: history navigation`, () => {
	const unhandledErrors = vi.fn();

	beforeEach(() => {
		config.onUnhandledError = unhandledErrors;
		TestBed.configureTestingModule({ providers: [provideLocationMocks()] });
	});

	afterEach(() => {
		config.onUnhandledError = null;
		unhandledErrors.mockReset();
		TestBed.inject(OverlayContainer).getContainerElement().remove();
	});

	it('opens again after a history navigation disposed the displayed tooltip', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;

		host.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);

		// Browser back/forward while the tooltip is displayed: the CDK disposes its overlay (`disposeOnNavigation`)
		(TestBed.inject(Location) as SpyLocation).simulateUrlPop('/previous');
		expect(directive.overlayRef).toBeUndefined();
		host.dispatchEvent(new MouseEvent('mouseleave'));
		tick(150);

		host.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);
		expect(unhandledErrors).not.toHaveBeenCalled();
		expect(directive.overlayRef?.hasAttached()).toBe(true);
		expect(directive.overlayRef?.overlayElement.id).toBe(host.getAttribute('aria-describedby'));
	}));
});

describe(`${LuTooltipTriggerDirective.name}: trigger disabled while focused`, () => {
	afterEach(() => {
		TestBed.inject(OverlayContainer).getContainerElement().remove();
	});

	it('closes without writing to a signal during the render when the trigger loses the focus', fakeAsync(() => {
		const fixture = TestBed.createComponent(DisabledHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

		host.focus();
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);

		fixture.componentInstance.disabled.set(true);
		expect(() => fixture.detectChanges()).not.toThrow();
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(false);
	}));
});

describe(`${LuTooltipTriggerDirective.name}: trigger hidden from under the pointer`, () => {
	// the test environment's IntersectionObserver never notifies: this one hands its callback over to the test
	let notifyIntersection: ((isIntersecting: boolean) => void) | undefined;

	beforeEach(() => {
		notifyIntersection = undefined;
		vi.stubGlobal(
			'IntersectionObserver',
			class {
				constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void) {
					notifyIntersection = (isIntersecting) => callback([{ isIntersecting }]);
				}
				observe() {}
				unobserve() {}
				disconnect() {
					notifyIntersection = undefined;
				}
			},
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		TestBed.inject(OverlayContainer).getContainerElement().remove();
	});

	function hover(fixture: ComponentFixture<PlainHostComponent>): HTMLElement {
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;
		host.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);
		return host;
	}

	it('closes when its trigger is hidden while displayed', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = hover(fixture);
		expect(directive.overlayRef?.hasAttached()).toBe(true);

		// no mouseleave: the trigger leaves from under a still pointer
		host.style.display = 'none';
		notifyIntersection?.(false);
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(false);
	}));

	it('stays open on a notification that leaves its trigger visible', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		hover(fixture);

		notifyIntersection?.(true);
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(true);
	}));

	it('stays open on a notification that leaves its trigger in the viewport, in a browser without checkVisibility (Safari < 17.4)', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;
		Object.defineProperty(host, 'checkVisibility', { value: undefined });
		hover(fixture);

		expect(() => {
			notifyIntersection?.(true);
			tick(150);
		}).not.toThrow();
		expect(directive.overlayRef?.hasAttached()).toBe(true);
	}));

	it('closes when its trigger is moved out of the viewport, in a browser without checkVisibility (Safari < 17.4)', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;
		Object.defineProperty(host, 'checkVisibility', { value: undefined });
		hover(fixture);

		notifyIntersection?.(false);
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(false);
	}));

	it('closes when its trigger is moved out of the viewport while displayed, as the CDK drag does with the dragged element', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		hover(fixture);

		// still rendered, only moved away
		notifyIntersection?.(false);
		tick(150);
		expect(directive.overlayRef?.hasAttached()).toBe(false);
	}));

	it('opens again once its hidden trigger is shown and hovered', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = hover(fixture);
		host.style.display = 'none';
		notifyIntersection?.(false);
		tick(150);

		host.style.display = '';
		hover(fixture);
		expect(directive.overlayRef?.hasAttached()).toBe(true);
	}));

	it('does not open for a trigger hidden before the opening', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;

		host.style.display = 'none';
		hover(fixture);
		expect(directive.overlayRef?.hasAttached() ?? false).toBe(false);
	}));

	it('opens once a trigger hidden at the opening is shown and hovered again, with no mouseleave in between', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		const host = fixture.nativeElement.querySelector('span') as HTMLElement;

		host.style.display = 'none';
		hover(fixture);

		host.style.display = '';
		hover(fixture);
		expect(directive.overlayRef?.hasAttached()).toBe(true);
	}));

	it('stops watching its trigger when the overlay is detached without closing the tooltip, as on scroll', fakeAsync(() => {
		const fixture = TestBed.createComponent(PlainHostComponent);
		fixture.detectChanges();
		const directive = directiveOf(fixture);
		hover(fixture);
		expect(notifyIntersection).toBeDefined();

		directive.overlayRef?.detach();
		expect(notifyIntersection).toBeUndefined();
	}));
});

@Component({
	selector: 'lu-tooltip-garden-host',
	template: `<span
		[luTooltip]="content()"
		[luTooltipDisabled]="disabled()"
		[luTooltipOnlyForDisplay]="onlyForDisplay()"
		[luTooltipPosition]="position()"
		[luTooltipEnterDelay]="enterDelay()"
		[luTooltipLeaveDelay]="leaveDelay()"
		>Leeks</span
	>`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class GardenHostComponent {
	readonly content = signal<string | SafeHtml>('Water the leeks');
	readonly disabled = signal(false);
	readonly onlyForDisplay = signal(false);
	readonly position = signal<TooltipPosition | null>(null);
	// 0 keeps the default delays of the directive
	readonly enterDelay = signal(0);
	readonly leaveDelay = signal(0);
}

@Component({
	selector: 'lu-tooltip-garden-row-host',
	template: `
		<span luTooltip="Water the leeks">Leeks</span>
		<span luTooltip="Pick the carrots">Carrots</span>
		<span luTooltip="Sow the beans" id="beans" tabindex="-1">Beans</span>
	`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class GardenRowHostComponent {}

@Component({
	selector: 'lu-tooltip-static-disabled-host',
	template: `<span luTooltip="Water the leeks" luTooltipDisabled>Leeks</span>`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class StaticDisabledHostComponent {}

@Component({
	selector: 'lu-tooltip-expanded-host',
	template: `<button type="button" luTooltip="Water the leeks" aria-expanded="true">Leeks</button>`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class ExpandedHostComponent {}

function overlayContainer(): HTMLElement {
	return TestBed.inject(OverlayContainer).getContainerElement();
}

/** The tooltip lives in an overlay, outside any fixture */
function tooltipPanel(): HTMLElement | null {
	return overlayContainer().querySelector('[role="tooltip"]');
}

/** The displayed content of the tooltip */
function bubble(): HTMLElement | null {
	return tooltipPanel()?.querySelector('.tooltip') ?? null;
}

function createGarden(setUp: (host: GardenHostComponent) => void = () => {}): { fixture: ComponentFixture<GardenHostComponent>; trigger: HTMLElement } {
	const fixture = TestBed.createComponent(GardenHostComponent);
	setUp(fixture.componentInstance);
	fixture.detectChanges();
	return { fixture, trigger: fixture.nativeElement.querySelector('span') as HTMLElement };
}

function triggerOf(fixture: ComponentFixture<unknown>, text: string): HTMLElement {
	return [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('span, button')].find((element) => element.textContent?.trim() === text)!;
}

function hoverOver(element: HTMLElement): void {
	element.dispatchEvent(new MouseEvent('mouseenter'));
	tick(150);
}

/** The tooltip can be attached only to describe its trigger, without being displayed */
function isDisplayed(): boolean {
	return bubble() !== null && bubble()?.closest<HTMLElement>('.cdk-overlay-pane')?.style.visibility !== 'hidden';
}

/**
 * happy-dom shows every focus: a browser does not show one that follows a mouse click.
 * Returns a function that makes it show the focus, as a key press does.
 */
function focusWithoutShowingIt(element: HTMLElement): () => void {
	const matches = element.matches.bind(element);
	const spy = vi.spyOn(element, 'matches').mockImplementation((selector) => selector !== ':focus-visible' && matches(selector));
	element.focus();
	tick(150);
	return () => spy.mockRestore();
}

function releaseKey(element: HTMLElement, key: string): void {
	element.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
	tick(150);
}

function pressEscape(element: HTMLElement): void {
	element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
	tick(150);
}

describe(`${LuTooltipTriggerDirective.name}: accessibility`, () => {
	afterEach(() => {
		overlayContainer().remove();
	});

	it('describes its trigger with a tooltip already in the page before it opens, as VoiceOver misses a late aria-describedby', fakeAsync(() => {
		const { trigger } = createGarden();
		const describedBy = trigger.getAttribute('aria-describedby') ?? '';

		expect(describedBy).toBe(`${trigger.id}-panel`);
		expect(document.getElementById(describedBy)).not.toBeNull();

		hoverOver(trigger);
		expect(document.getElementById(describedBy)?.querySelector('[role="tooltip"]')?.textContent?.trim()).toBe('Water the leeks');
	}));

	it('turns a trigger that cannot take the focus into a focusable button', () => {
		const { trigger } = createGarden();

		expect(trigger.getAttribute('tabindex')).toBe('0');
		expect(trigger.getAttribute('role')).toBe('button');
	});

	it('leaves a native button as it is', () => {
		const fixture = TestBed.createComponent(DisabledHostComponent);
		fixture.detectChanges();
		const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

		expect(button.hasAttribute('tabindex')).toBe(false);
		expect(button.hasAttribute('role')).toBe(false);
	});

	it('keeps the tabindex its trigger already has', () => {
		const fixture = TestBed.createComponent(GardenRowHostComponent);
		fixture.detectChanges();

		expect(triggerOf(fixture, 'Beans').getAttribute('tabindex')).toBe('-1');
	});

	it('gives each trigger its own tooltip', () => {
		const fixture = TestBed.createComponent(GardenRowHostComponent);
		fixture.detectChanges();
		const leeks = triggerOf(fixture, 'Leeks').getAttribute('aria-describedby') ?? '';
		const carrots = triggerOf(fixture, 'Carrots').getAttribute('aria-describedby') ?? '';

		expect(leeks).not.toBe(carrots);
		expect(document.getElementById(leeks)).not.toBeNull();
		expect(document.getElementById(carrots)).not.toBeNull();
	});

	it('builds the id of its tooltip from the id of its trigger', () => {
		const fixture = TestBed.createComponent(GardenRowHostComponent);
		fixture.detectChanges();
		const beans = triggerOf(fixture, 'Beans');

		expect(beans.id).toBe('beans');
		expect(beans.getAttribute('aria-describedby')).toBe('beans-panel');
		expect(document.getElementById('beans-panel')).not.toBeNull();
	});

	it('hides its tooltip from screen readers with luTooltipOnlyForDisplay, and still shows it', fakeAsync(() => {
		const { trigger } = createGarden((host) => host.onlyForDisplay.set(true));

		expect(trigger.hasAttribute('aria-describedby')).toBe(false);
		expect(trigger.hasAttribute('role')).toBe(false);

		hoverOver(trigger);
		expect(bubble()?.textContent).toBe('Water the leeks');
	}));

	it('neither describes its trigger nor opens when disabled', fakeAsync(() => {
		const { trigger } = createGarden((host) => host.disabled.set(true));

		expect(trigger.hasAttribute('aria-describedby')).toBe(false);
		expect(trigger.hasAttribute('tabindex')).toBe(false);

		hoverOver(trigger);
		trigger.dispatchEvent(new FocusEvent('focus'));
		tick(150);
		expect(bubble()).toBeNull();
	}));

	it('is disabled by a luTooltipDisabled attribute without value', fakeAsync(() => {
		const fixture = TestBed.createComponent(StaticDisabledHostComponent);
		fixture.detectChanges();
		const trigger = triggerOf(fixture, 'Leeks');

		expect(trigger.hasAttribute('aria-describedby')).toBe(false);

		hoverOver(trigger);
		expect(bubble()).toBeNull();
	}));

	it('closes on Escape and leaves the focus on its trigger', fakeAsync(() => {
		const { trigger } = createGarden();
		trigger.focus();
		tick(150);
		expect(bubble()).not.toBeNull();

		pressEscape(trigger);

		expect(bubble()).toBeNull();
		expect(document.activeElement).toBe(trigger);
	}));

	it('opens again on hover after an Escape', fakeAsync(() => {
		const { trigger } = createGarden();
		trigger.focus();
		tick(150);
		pressEscape(trigger);

		hoverOver(trigger);

		expect(bubble()?.textContent).toBe('Water the leeks');
	}));

	it('does not open on a focus the browser does not show, as when a menu opened with the mouse focuses it, and still opens on hover', fakeAsync(() => {
		const { trigger } = createGarden();
		focusWithoutShowingIt(trigger);
		expect(isDisplayed()).toBe(false);

		hoverOver(trigger);
		expect(isDisplayed()).toBe(true);
	}));

	it('describes its trigger without opening on a focus the browser does not show, until the focus leaves', fakeAsync(() => {
		const { trigger } = createGarden();
		focusWithoutShowingIt(trigger);

		expect(document.getElementById(trigger.getAttribute('aria-describedby') ?? '')?.textContent?.trim()).toBe('Water the leeks');
		expect(isDisplayed()).toBe(false);

		trigger.blur();
		tick(150);
		expect(bubble()).toBeNull();
	}));

	it('attaches nothing on a focus the browser does not show with luTooltipOnlyForDisplay, as there is no description to fill', fakeAsync(() => {
		const { trigger } = createGarden((host) => host.onlyForDisplay.set(true));
		focusWithoutShowingIt(trigger);

		expect(bubble()).toBeNull();
	}));

	it('stays open when a click gives its hovered trigger a focus the browser does not show', fakeAsync(() => {
		const { trigger } = createGarden();
		hoverOver(trigger);
		focusWithoutShowingIt(trigger);

		expect(isDisplayed()).toBe(true);
	}));

	it.each([false, true])(
		'opens once a key press makes the browser show the focus (luTooltipOnlyForDisplay: %s)',
		fakeAsync((onlyForDisplay: boolean) => {
			const { trigger } = createGarden((host) => host.onlyForDisplay.set(onlyForDisplay));
			const showFocus = focusWithoutShowingIt(trigger);

			// a key that does not make the browser show the focus, such as a modifier
			releaseKey(trigger, 'Control');
			expect(isDisplayed()).toBe(false);

			showFocus();
			releaseKey(trigger, 'ArrowDown');
			expect(isDisplayed()).toBe(true);
		}),
	);

	it('does not open on the release of Escape, even when it makes the browser show the focus', fakeAsync(() => {
		const { trigger } = createGarden();
		const showFocus = focusWithoutShowingIt(trigger);

		showFocus();
		releaseKey(trigger, 'Escape');
		expect(isDisplayed()).toBe(false);
	}));

	it('does not open again on a key press after an Escape', fakeAsync(() => {
		const { trigger } = createGarden();
		trigger.focus();
		tick(150);
		pressEscape(trigger);

		releaseKey(trigger, 'ArrowDown');
		expect(isDisplayed()).toBe(false);
	}));

	it('opens on a focus the browser shows, as when the keyboard reaches it', fakeAsync(() => {
		const { trigger } = createGarden();

		trigger.focus();
		tick(150);

		expect(bubble()?.textContent).toBe('Water the leeks');
	}));

	it('does not open on the focus of a trigger whose panel is expanded, and still opens on hover', fakeAsync(() => {
		const fixture = TestBed.createComponent(ExpandedHostComponent);
		fixture.detectChanges();
		const trigger = triggerOf(fixture, 'Leeks');

		trigger.focus();
		tick(150);
		expect(bubble()).toBeNull();

		hoverOver(trigger);
		expect(bubble()).not.toBeNull();
	}));
});

describe(`${LuTooltipTriggerDirective.name}: lifecycle and content`, () => {
	afterEach(() => {
		overlayContainer().remove();
	});

	it('removes its tooltip when its trigger is destroyed while it is displayed', fakeAsync(() => {
		const { fixture, trigger } = createGarden();
		hoverOver(trigger);
		expect(tooltipPanel()).not.toBeNull();

		fixture.destroy();
		tick(150);

		expect(tooltipPanel()).toBeNull();
	}));

	it('does not open a tooltip still pending when its trigger is destroyed', fakeAsync(() => {
		const { fixture, trigger } = createGarden();
		trigger.dispatchEvent(new MouseEvent('mouseenter'));
		// hands the opening over to its timer, which has not fired yet when the trigger goes away
		TestBed.tick();

		fixture.destroy();
		tick(150);

		expect(tooltipPanel()).toBeNull();
	}));

	it('updates the content of a displayed tooltip', fakeAsync(() => {
		const { fixture, trigger } = createGarden();
		hoverOver(trigger);

		fixture.componentInstance.content.set('Water the carrots');
		fixture.detectChanges();
		tick();

		expect(bubble()?.textContent).toBe('Water the carrots');
	}));

	it('strips what is unsafe from its HTML content', fakeAsync(() => {
		// Angular warns about the content it strips
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { trigger } = createGarden((host) => host.content.set('<b>Leeks</b><img src="leeks.png" onerror="alert(1)">'));

		hoverOver(trigger);

		expect(bubble()?.querySelector('b')?.textContent).toBe('Leeks');
		expect(bubble()?.querySelector('[onerror]')).toBeNull();
	}));

	it('keeps as it is the HTML its consumer trusts', fakeAsync(() => {
		const trusted = TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<span style="color: green">Leeks</span>');
		const { trigger } = createGarden((host) => host.content.set(trusted));

		hoverOver(trigger);

		expect(bubble()?.querySelector('span')?.getAttribute('style')).toBe('color: green');
	}));

	it('still closes a tooltip disabled while it is displayed', fakeAsync(() => {
		const { fixture, trigger } = createGarden();
		hoverOver(trigger);

		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();
		trigger.dispatchEvent(new MouseEvent('mouseleave'));
		tick(150);

		expect(tooltipPanel()).toBeNull();
	}));

	it.each<[TooltipPosition, string]>([
		['above', 'is-above'],
		['below', 'is-below'],
		['before', 'is-before'],
		['after', 'is-after'],
	])(
		'places its tooltip %s its trigger',
		fakeAsync((position: TooltipPosition, positionClass: string) => {
			const { trigger } = createGarden((host) => host.position.set(position));

			hoverOver(trigger);

			expect(bubble()?.classList).toContain(positionClass);
			expect([...(bubble()?.classList ?? [])].filter((className) => className.startsWith('is-'))).toEqual([positionClass]);
		}),
	);
});

describe(`${LuTooltipTriggerDirective.name}: hovering the tooltip`, () => {
	afterEach(() => {
		overlayContainer().remove();
	});

	it('stays open while the pointer moves from its trigger onto the tooltip', fakeAsync(() => {
		const { trigger } = createGarden();
		hoverOver(trigger);

		trigger.dispatchEvent(new MouseEvent('mouseleave'));
		tooltipPanel()?.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);

		expect(bubble()).not.toBeNull();
	}));

	it('closes once the pointer leaves the tooltip', fakeAsync(() => {
		const { trigger } = createGarden();
		hoverOver(trigger);
		trigger.dispatchEvent(new MouseEvent('mouseleave'));
		tooltipPanel()?.dispatchEvent(new MouseEvent('mouseenter'));
		tick(150);

		tooltipPanel()?.dispatchEvent(new MouseEvent('mouseleave'));
		tick(150);

		expect(tooltipPanel()).toBeNull();
	}));

	it.each<[string, number, number]>([
		['the default', 0, 100],
		['a custom', 300, 300],
	])(
		'waits for %s leave delay before closing',
		fakeAsync((_label: string, leaveDelay: number, expectedDelay: number) => {
			const { trigger } = createGarden((host) => host.leaveDelay.set(leaveDelay));
			hoverOver(trigger);

			trigger.dispatchEvent(new MouseEvent('mouseleave'));
			tick(expectedDelay - 10);
			expect(tooltipPanel()).not.toBeNull();

			tick(20);
			expect(tooltipPanel()).toBeNull();
		}),
	);

	it.each<[string, number, string]>([
		['the default', 0, '300ms'],
		['a custom', 500, '500ms'],
	])(
		'shows its content right away and leaves %s enter delay to the animation',
		fakeAsync((_label: string, enterDelay: number, animationDelay: string) => {
			const { trigger } = createGarden((host) => host.enterDelay.set(enterDelay));

			trigger.dispatchEvent(new MouseEvent('mouseenter'));
			tick(1);

			expect(bubble()?.textContent).toBe('Water the leeks');
			expect(bubble()?.style.getPropertyValue('--components-tooltip-animationDelay')).toBe(animationDelay);
		}),
	);
});

/** An anchor reference, the way an index table row hands its element over */
@Component({
	selector: 'lu-tooltip-garden-bed-test',
	template: 'Garden bed',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class GardenBedComponent implements LuTooltipAnchorRef {
	readonly elementRef = inject(ElementRef);

	getElementRef(): ElementRef {
		return this.elementRef;
	}
}

@Component({
	selector: 'lu-tooltip-anchored-host',
	template: `
		<lu-tooltip-garden-bed-test #bed />
		<span #sign>Sign</span>
		<span luTooltip="Water the leeks" [luTooltipAnchor]="anchor() === 'bed' ? bed : anchor() === 'sign' ? sign : null">Leeks</span>
	`,
	imports: [LuTooltipTriggerDirective, GardenBedComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class AnchoredHostComponent {
	readonly anchor = signal<'bed' | 'sign' | null>(null);
}

describe(`${LuTooltipTriggerDirective.name}: anchor`, () => {
	afterEach(() => {
		overlayContainer().remove();
	});

	function originOf(anchor: 'bed' | 'sign' | null): { origin: unknown; fixture: ComponentFixture<AnchoredHostComponent> } {
		const connectedTo = vi.spyOn(OverlayPositionBuilder.prototype, 'flexibleConnectedTo');
		const fixture = TestBed.createComponent(AnchoredHostComponent);
		fixture.componentInstance.anchor.set(anchor);
		fixture.detectChanges();

		hoverOver(triggerOf(fixture, 'Leeks'));

		return { origin: connectedTo.mock.lastCall?.[0], fixture };
	}

	it('positions its tooltip next to its trigger without an anchor', fakeAsync(() => {
		const { origin, fixture } = originOf(null);

		expect((origin as ElementRef).nativeElement).toBe(triggerOf(fixture, 'Leeks'));
	}));

	it('positions its tooltip next to the element given as anchor', fakeAsync(() => {
		const { origin, fixture } = originOf('sign');

		expect(origin).toBe(triggerOf(fixture, 'Sign'));
	}));

	it('positions its tooltip next to the element of an anchor reference', fakeAsync(() => {
		const { origin, fixture } = originOf('bed');

		expect((origin as ElementRef).nativeElement).toBe(fixture.nativeElement.querySelector('lu-tooltip-garden-bed-test'));
	}));
});

@Component({
	selector: 'lu-tooltip-ellipsis-host',
	template: `<span luTooltip luTooltipWhenEllipsis>Water the leeks, then the carrots</span>`,
	imports: [LuTooltipTriggerDirective],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class EllipsisHostComponent {}

describe(`${LuTooltipTriggerDirective.name}: ellipsis measurement`, () => {
	// happy-dom lays nothing out: the observers notify at once and the widths are set by each test
	class NotifyingObserver {
		constructor(private readonly callback: (entries: Partial<IntersectionObserverEntry>[]) => void) {}

		observe(target: Element): void {
			setTimeout(() => this.callback([{ isIntersecting: true, target }]));
		}

		unobserve(): void {}

		disconnect(): void {}
	}

	beforeEach(() => {
		vi.stubGlobal('IntersectionObserver', NotifyingObserver);
		vi.stubGlobal('ResizeObserver', NotifyingObserver);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		overlayContainer().remove();
	});

	/** The computed style of an element, with some of its properties replaced */
	function styleWith(style: CSSStyleDeclaration, overrides: Partial<Record<keyof CSSStyleDeclaration, string>>): CSSStyleDeclaration {
		return new Proxy(style, {
			get: (target, property) => {
				if (property in overrides) {
					return overrides[property as keyof CSSStyleDeclaration];
				}
				const value: unknown = Reflect.get(target, property, target);
				return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
			},
		});
	}

	/** Measures a truncated trigger of `triggerWidth` whose text alone takes `textWidth` */
	function measure(triggerWidth: string, textWidth: string): HTMLElement {
		const fixture = TestBed.createComponent(EllipsisHostComponent);
		const trigger = triggerOf(fixture, 'Water the leeks, then the carrots');
		const getComputedStyle = globalThis.getComputedStyle.bind(globalThis);
		vi.spyOn(globalThis, 'getComputedStyle').mockImplementation((element) => {
			if (element === trigger) {
				return styleWith(getComputedStyle(element), { textOverflow: 'ellipsis', display: 'block', width: triggerWidth });
			}
			// the hidden clone the directive measures the text with
			if (element.getAttribute('aria-hidden') === 'true' && element.parentElement === document.body) {
				return styleWith(getComputedStyle(element), { width: textWidth });
			}
			return getComputedStyle(element);
		});

		// visibility, then resize notification, then the after-render phases, then the accessibility effect
		fixture.detectChanges();
		for (let pass = 0; pass < 3; pass++) {
			tick();
			TestBed.tick();
		}
		return trigger;
	}

	it('makes a trigger whose text is wider focusable, and shows the text on hover', fakeAsync(() => {
		const trigger = measure('100px', '120px');

		expect(trigger.getAttribute('tabindex')).toBe('0');

		hoverOver(trigger);
		expect(bubble()?.textContent).toBe('Water the leeks, then the carrots');
	}));

	it('leaves a trigger whose text fits out of the tab order and closed', fakeAsync(() => {
		const trigger = measure('100px', '80px');

		expect(trigger.hasAttribute('tabindex')).toBe(false);

		hoverOver(trigger);
		expect(tooltipPanel()).toBeNull();
	}));

	it('ignores a difference of less than a thousandth of a pixel between the text and its trigger', fakeAsync(() => {
		const trigger = measure('100px', '100.0004px');

		expect(trigger.hasAttribute('tabindex')).toBe(false);
	}));

	it('counts a text a thousandth of a pixel wider than its trigger as truncated', fakeAsync(() => {
		const trigger = measure('100px', '100.001px');

		expect(trigger.getAttribute('tabindex')).toBe('0');
	}));
});
