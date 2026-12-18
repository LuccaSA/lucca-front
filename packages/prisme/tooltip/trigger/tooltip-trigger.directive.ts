import {
	FlexibleConnectedPositionStrategy,
	FlexibleConnectedPositionStrategyOrigin,
	HorizontalConnectionPos,
	OriginConnectionPosition,
	Overlay,
	OverlayConnectionPosition,
	OverlayRef,
	VerticalConnectionPos,
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { DOCUMENT } from '@angular/common';
import { afterRenderEffect, computed, DestroyRef, Directive, effect, EffectRef, ElementRef, inject, Injector, input, linkedSignal, OnDestroy, Renderer2, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { SafeHtml } from '@angular/platform-browser';
import { getPushPanelViewportMargin, isNil, isNotNil, luBooleanAttribute, luNumberAttribute, ɵeffectWithDeps, ɵHOST_DESCRIPTION, ɵHostDescription } from '@lucca/prisme/core';
import { startWith, timer } from 'rxjs';
import { debounce, filter, map, tap } from 'rxjs/operators';
import { LuTooltipPanelComponent } from '../panel';
import { TooltipPosition } from './tooltip-position';
import { TooltipVisibilityObserver } from './tooltip-visibility.observer';

export interface LuTooltipAnchorRef {
	getElementRef(): ElementRef;
}

/** `describe` fills the description of the trigger for screen readers, without displaying the tooltip */
type TooltipAction = 'open' | 'describe' | 'close';

let nextId = 0;

@Directive({
	selector: '[luTooltip],[prTooltip]',
	exportAs: 'luTooltip',
	providers: [{ provide: ɵHOST_DESCRIPTION, useExisting: LuTooltipTriggerDirective }],
	host: {
		'[attr.aria-describedby]': 'ariaDescribedBy()',
		'[attr.id]': 'id()',
		class: 'tooltip_trigger',
		'[class.is-whenEllipsis]': 'luTooltipWhenEllipsis()',
	},
})
export class LuTooltipTriggerDirective implements OnDestroy, ɵHostDescription {
	readonly #overlay = inject(Overlay);
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
	readonly #renderer = inject(Renderer2);
	readonly #document = inject(DOCUMENT);
	readonly #injector = inject(Injector);
	readonly #destroyRef = inject(DestroyRef);
	readonly #visibilityObserver = inject(TooltipVisibilityObserver);

	readonly luTooltipInput = input<string | SafeHtml>('', { alias: 'luTooltip' });
	readonly luTooltip = linkedSignal<string | SafeHtml>(() => this.luTooltipInput());
	readonly prTooltipInput = input<string | SafeHtml>('', { alias: 'prTooltip' });
	readonly prTooltip = linkedSignal<string | SafeHtml>(() => this.prTooltipInput());
	readonly tooltipContent = computed(() => this.luTooltip() || this.prTooltip());

	readonly luTooltipEnterDelay = input(0, { transform: luNumberAttribute });
	readonly prTooltipEnterDelay = input(300, { transform: luNumberAttribute });
	readonly tooltipEnterDelay = computed(() => this.luTooltipEnterDelay() || this.prTooltipEnterDelay());

	readonly luTooltipLeaveDelay = input(0, { transform: luNumberAttribute });
	readonly prTooltipLeaveDelay = input(100, { transform: luNumberAttribute });
	readonly tooltipLeaveDelay = computed(() => this.luTooltipLeaveDelay() || this.prTooltipLeaveDelay());

	readonly luTooltipDisabled = input(false, { transform: luBooleanAttribute });
	readonly prTooltipDisabled = input(false, { transform: luBooleanAttribute });
	readonly tooltipDisabled = computed(() => this.prTooltipDisabled() || this.luTooltipDisabled());

	readonly luTooltipOnlyForDisplay = input(false, { transform: luBooleanAttribute });
	readonly prTooltipOnlyForDisplay = input(false, { transform: luBooleanAttribute });
	readonly tooltipOnlyForDisplay = computed(() => this.prTooltipOnlyForDisplay() || this.luTooltipOnlyForDisplay());

	readonly luTooltipPosition = input<TooltipPosition | null>(null);
	readonly prTooltipPosition = input<TooltipPosition>('above');
	readonly tooltipPosition = computed(() => this.luTooltipPosition() ?? this.prTooltipPosition());

	readonly luTooltipWhenEllipsisInput = input(false, { alias: 'luTooltipWhenEllipsis', transform: luBooleanAttribute });
	readonly prTooltipWhenEllipsisInput = input(false, { alias: 'prTooltipWhenEllipsis', transform: luBooleanAttribute });

	readonly luTooltipWhenEllipsis = linkedSignal(() => this.luTooltipWhenEllipsisInput());
	readonly prTooltipWhenEllipsis = linkedSignal(() => this.prTooltipWhenEllipsisInput());
	readonly tooltipWhenEllipsis = computed(() => this.prTooltipWhenEllipsis() || this.luTooltipWhenEllipsis());

	readonly luTooltipAnchor = input<FlexibleConnectedPositionStrategyOrigin | LuTooltipAnchorRef | null | undefined>(null);
	readonly prTooltipAnchor = input<FlexibleConnectedPositionStrategyOrigin | LuTooltipAnchorRef | null | undefined>(this.#host);
	readonly tooltipAnchor = computed(() => this.luTooltipAnchor() || this.prTooltipAnchor());

	readonly luTooltipTriggerAnchor = input<ElementRef<HTMLElement> | HTMLElement | LuTooltipAnchorRef | null | undefined>(null);
	readonly prTooltipTriggerAnchor = input<ElementRef<HTMLElement> | HTMLElement | LuTooltipAnchorRef | null | undefined>(null);
	readonly tooltipTriggerAnchor = computed(() => this.luTooltipTriggerAnchor() || this.prTooltipTriggerAnchor());

	readonly id = input<string>(`${this.#host.nativeElement.tagName.toLowerCase()}-tooltip-${nextId++}`);

	readonly ariaDescribedBy = computed(() => {
		if (this.tooltipDisabled() || this.tooltipWhenEllipsis() || this.tooltipOnlyForDisplay()) {
			return null;
		}
		return `${this.id()}-panel`;
	});

	readonly describesHost = computed(() => this.ariaDescribedBy() !== null && !!this.tooltipContent());

	overlayRef?: OverlayRef;

	// 0 until the element first appears; bumped for the initial measurement and on every real
	// size/content change. Scrolling in and out of view does NOT bump it (see #armMeasurementObservers).
	readonly #measureTrigger = signal(0);

	// guards the one-time setup of the persistent resize/mutation observers
	#measurementObserversArmed = false;

	// the IntersectionObserver callback and a debounced 'open' action (see openTooltip) can
	// fire after the view is destroyed; avoid touching the destroyed injector (NG0911) or
	// recreating the overlay when that happens
	#destroyed = false;

	// written only from the `read` phase of the afterRenderEffect below
	readonly #hasEllipsis = signal(false);

	// reusable hidden clone, one per directive, used to measure the unconstrained width
	#clone?: HTMLDivElement;

	// Each measurement phase hands over to the next one through these signals rather than through
	// the value `afterRenderEffect` pipes between phases. A phase only receives that value when the
	// phases before it ran in the same pass; a directive created while the after-render hooks are
	// running starts mid-pipeline and gets Angular's `registerCleanupFn` as its first argument
	// instead. Calling it then registers `undefined` as a cleanup function, which throws
	// `fn is not a function` when the view is destroyed, far away from the cause.
	readonly #measurementRequest = signal<{ host: HTMLElement; cloneStyles: Record<string, string> } | null>(null);
	readonly #preparedMeasurement = signal<{ host: HTMLElement; clone: HTMLDivElement } | null>(null);

	readonly #action = signal<TooltipAction | null>(null);
	readonly #realAction = linkedSignal<TooltipAction | null, TooltipAction | null>({
		source: this.#action,
		computation: (action, previous): TooltipAction | null => {
			if (!action || action === 'close') {
				return action;
			}

			// We only filter open events because even if it's disabled while opened,
			// we want the tooltip to be able to close itself no matter what
			if (this.tooltipDisabled()) {
				return previous?.value ?? null;
			}

			if (action === 'open' && this.tooltipWhenEllipsis()) {
				return this.#hasEllipsis() ? 'open' : (previous?.value ?? null);
			}

			return action;
		},
	});

	#effectRef?: EffectRef;

	// panel of the tooltip while it is displayed, see onEscape and attachTooltip
	#panel?: LuTooltipPanelComponent;

	// pane the focus moved into when it last left this trigger, or null
	#focusLeftToPane: Element | null = null;

	// watches the trigger while the tooltip is displayed, see #closeWhenTriggerHidden
	#triggerVisibilityObserver?: IntersectionObserver;

	constructor() {
		this.#destroyRef.onDestroy(() => (this.#destroyed = true));

		// content attach/detach — immediate on open, VoiceOver/Safari misses a late aria-describedby
		toObservable(this.#realAction)
			.pipe(
				filter(isNotNil),
				debounce((action) => timer(action === 'close' ? this.tooltipLeaveDelay() : 0)),
				tap((action) => {
					if (action === 'open') {
						this.attachTooltip(true);
					} else if (action === 'describe' && this.ariaDescribedBy() !== null) {
						this.attachTooltip(false);
					} else {
						this.closeTooltip();
					}
				}),
				takeUntilDestroyed(),
			)
			.subscribe();

		effect(() => {
			if (!this.tooltipDisabled() && (!this.tooltipWhenEllipsis() || this.#hasEllipsis())) {
				this.setAccessibilityProperties(0);
			} else {
				this.setAccessibilityProperties(null);
			}
		});

		effect((onCleanup) => {
			const trigger = this.#resolveTriggerAnchorElement() ?? this.#host.nativeElement;

			const listen = <T>(eventName: string, callback: (event: T) => void) => this.#renderer.listen(trigger, eventName, (event: T) => untracked(() => callback(event)));

			const unlisten = [
				listen('mouseenter', () => this.onMouseEnter()),
				listen('mouseleave', () => this.onMouseLeave()),
				listen('focus', () => this.onFocus()),
				listen('blur', () => this.onBlur()),
				listen('focusout', (event: FocusEvent) => this.onFocusOut(event)),
				listen('keydown', (event: KeyboardEvent) => {
					if (event.key === 'Escape') {
						this.onEscape(event);
					}
				}),
				listen('keyup', (event: KeyboardEvent) => this.#onKeyup(event)),
			];
			onCleanup(() => unlisten.forEach((fn) => fn()));
		});

		// Defer the first measurement until the element is near the viewport, then stop tracking
		// visibility: scrolling must not re-measure, so we arm the resize/mutation observers once.
		// A single shared IntersectionObserver handles every tooltip (see TooltipVisibilityObserver).
		effect((onCleanup) => {
			if (!this.tooltipWhenEllipsis() || this.tooltipDisabled() || this.#measurementObserversArmed) {
				return;
			}

			const el = this.#host.nativeElement;
			this.#visibilityObserver.observeOnce(el, () => this.#armMeasurementObservers());

			onCleanup(() => this.#visibilityObserver.unobserve(el));
		});

		// Ellipsis measurement, split across afterRenderEffect phases so that — across every tooltip
		// on the page — all DOM writes happen together, then all geometry reads happen together.
		// This keeps the whole batch to a single forced reflow instead of one reflow per element.
		afterRenderEffect({
			earlyRead: () => {
				this.#measurementRequest.set(this.#readMeasurementRequest());
			},
			write: () => {
				const request = this.#measurementRequest();
				if (!request) {
					this.#preparedMeasurement.set(null);
					return;
				}
				const clone = (this.#clone ??= this.#createClone());
				Object.assign(clone.style, request.cloneStyles);
				const html = request.host.innerHTML;
				// Writing the same markup back would invalidate layout for nothing, and every tooltip
				// measured after this one would then pay for a new layout on its first geometry read.
				if (clone.innerHTML !== html) {
					clone.innerHTML = html;
				}
				this.#preparedMeasurement.set({ host: request.host, clone });
			},
			read: () => {
				const measurement = this.#preparedMeasurement();
				if (!measurement) {
					this.#hasEllipsis.set(false);
					return;
				}
				// Computed `width`, unlike `getBoundingClientRect`, ignores ancestor CSS transforms
				// (e.g. the popover's scale-in animation), so a mid-animation read can't mistake the
				// host for narrower than it is and get stuck with a false "has ellipsis".
				const cloneWidth = parseFloat(getComputedStyle(measurement.clone).width);
				const hostWidth = parseFloat(getComputedStyle(measurement.host).width);
				// rounded to 3 decimals to ignore sub-pixel noise
				this.#hasEllipsis.set(Math.round(cloneWidth * 1000) > Math.round(hostWidth * 1000));
			},
		});

		this.#destroyRef.onDestroy(() => this.#clone?.remove());
	}

	// Set up — once — the observers that ask for a re-measurement on real size/content changes.
	// They stay connected for the directive lifetime (even off-screen), so scrolling never
	// re-measures; only an actual resize/mutation does.
	#armMeasurementObservers(): void {
		if (this.#measurementObserversArmed || this.#destroyed) {
			return;
		}
		this.#measurementObserversArmed = true;

		const el = this.#host.nativeElement;
		const bump = () => this.#measureTrigger.update((v) => v + 1);

		// `observe` always delivers an initial notification, which doubles as the first measurement:
		// asking for one here as well would measure every tooltip on the page twice.
		const resizeObserver = new ResizeObserver(() => bump());
		resizeObserver.observe(el);

		const mutationObserver = new MutationObserver(() => bump());
		mutationObserver.observe(el, { characterData: true, subtree: true, childList: true });

		this.#destroyRef.onDestroy(() => {
			resizeObserver.disconnect();
			mutationObserver.disconnect();
		});
	}

	// Reads everything the measurement needs from the host, in the read-only phase.
	#readMeasurementRequest(): { host: HTMLElement; cloneStyles: Record<string, string> } | null {
		// reading the trigger registers the dependency; 0 means "not measured yet"
		const measured = this.#measureTrigger() > 0;
		if (!measured || this.tooltipDisabled() || !this.tooltipWhenEllipsis()) {
			return null;
		}
		const host = this.#host.nativeElement;
		// A `CSSStyleDeclaration` is live: reading one property from it in the write phase, after
		// another tooltip has already mutated the DOM, forces a full style recalculation — once per
		// tooltip on the page. Every value is therefore copied out here.
		const { textOverflow, display, padding, borderWidth, borderStyle, boxSizing, fontFamily, fontWeight, fontStyle, fontSize } = getComputedStyle(host);
		// No need to run a test if the element is not truncated
		// or if its `display` property is set to `inline`
		// (especially for Safari, which still calculates a width, unlike other browsers)
		if (textOverflow !== 'ellipsis' || display === 'inline') {
			return null;
		}
		return { host, cloneStyles: { padding, borderWidth, borderStyle, boxSizing, fontFamily, fontWeight, fontStyle, fontSize } };
	}

	#createClone(): HTMLDivElement {
		const clone = this.#document.createElement('div');
		clone.setAttribute('aria-hidden', 'true');
		Object.assign(clone.style, {
			inlineSize: 'fit-content',
			whiteSpace: 'nowrap',
			// `fixed` + pinned origin keeps the (potentially very wide) clone out of the
			// document's scrollable overflow, so measuring never flashes a scrollbar.
			position: 'fixed',
			insetBlockStart: '0',
			insetInlineStart: '0',
			visibility: 'hidden',
			pointerEvents: 'none',
			contain: 'layout',
		});
		this.#document.body.appendChild(clone);
		return clone;
	}

	onMouseEnter() {
		this.#action.set('open');
	}

	onMouseLeave() {
		this.#action.set('close');
	}

	onFocus() {
		const leftToPane = this.#focusLeftToPane;
		this.#focusLeftToPane = null;

		// A closing overlay hands the focus back to its trigger.
		// That is not the user reaching the trigger, so the tooltip stays closed.
		if (this.#isForeignPane(leftToPane)) {
			return;
		}

		this.#followFocus();
	}

	#onKeyup(event: KeyboardEvent): void {
		// The browser starts showing the focus at the first key press, without a new focus event.
		if (this.#action() === 'describe' && event.key !== 'Escape') {
			this.#followFocus();
		}
	}

	#followFocus(): void {
		if (this.#host.nativeElement.getAttribute('aria-expanded') === 'true') {
			return;
		}

		// A focus the browser does not show follows a mouse click, such as a menu opened with the mouse
		// that focuses its first item: the pointer did not reach the trigger, so the tooltip stays closed.
		const trigger = this.#resolveTriggerAnchorElement() ?? this.#host.nativeElement;
		if (trigger.matches(':focus-visible')) {
			this.#action.set('open');
		} else if (this.#action() !== 'open') {
			this.#action.set('describe');
		}
	}

	onFocusOut(event: FocusEvent) {
		// Captured on the way out.
		// Some overlays dispose their pane before handing the focus back, leaving nothing to inspect.
		this.#focusLeftToPane = event.relatedTarget instanceof Element ? this.#paneOf(event.relatedTarget) : null;
	}

	#isForeignPane(pane: Element | null): boolean {
		// Panes, not the whole container.
		// A trigger inside an overlay keeps its tooltip when the focus moves within that same overlay.
		return isNotNil(pane) && pane !== this.#paneOf(this.#host.nativeElement);
	}

	#paneOf(element: Element): Element | null {
		return element.closest('.cdk-overlay-pane');
	}

	onBlur() {
		this.#action.set('close');
	}

	onEscape(event: Event) {
		// CDK hands Escape to the topmost overlay once it reaches the body. Only a tooltip that displays
		// something consumes it: otherwise a dialog, popover or dropdown around the trigger would never close on Escape.
		// An empty tooltip (an optional label, such as on a calendar day) is attached but displays nothing.
		if (this.#panel?.content()) {
			event.stopPropagation();
		}
		this.#action.set(null);
		this.closeTooltip();
	}

	requestOpen() {
		this.#action.set('open');
	}

	requestClose() {
		this.#action.set('close');
	}

	ngOnDestroy(): void {
		this.closeTooltip();
		if (this.overlayRef) {
			this.overlayRef.dispose();
			delete this.overlayRef;
		}
	}

	private prepareOverlay(): OverlayRef {
		if (this.overlayRef) {
			return this.overlayRef;
		}
		const overlayRef = this.#overlay.create({
			scrollStrategy: this.#overlay.scrollStrategies.close(),
			disposeOnNavigation: true,
		});
		// `disposeOnNavigation` disposes the overlay on a history navigation (browser back/forward)
		// while this directive may live on: forget it then, so the next opening creates a new one
		// instead of attaching to a disposed overlay (`attach()` returns null).
		overlayRef
			.detachments()
			.pipe(takeUntilDestroyed(this.#destroyRef))
			.subscribe({
				// every detachment, including the CDK's own (close on scroll, dispose on navigation)
				next: () => {
					this.#panel = undefined;
					this.#triggerVisibilityObserver?.disconnect();
					this.#triggerVisibilityObserver = undefined;
				},
				complete: () => {
					if (this.overlayRef === overlayRef) {
						delete this.overlayRef;
						// the content effect writes to the disposed panel: a reopening would overwrite it without destroying it
						this.#effectRef?.destroy();
					}
				},
			});
		const describedBy = this.ariaDescribedBy();
		if (describedBy !== null) {
			overlayRef.overlayElement.id = describedBy;
		}
		this.overlayRef = overlayRef;
		return overlayRef;
	}

	private attachTooltip(displayed: boolean): void {
		// A pending debounced 'open' is flushed when `toObservable(#realAction)` completes on
		// destroy (`debounce` re-emits the held value on completion), i.e. AFTER ngOnDestroy has
		// disposed the overlay. Opening then would recreate an overlay anchored to a detached
		// host — pinned to the viewport's top-left corner — that nothing would ever dispose.
		if (this.#destroyed) {
			return;
		}
		if (this.overlayRef?.hasAttached()) {
			if (isNotNil(this.#panel) === displayed) {
				return;
			}
			// attached anew, so that the position and the enter delay start from the actual opening
			this.closeTooltip();
		}
		const trigger = this.#resolveTriggerAnchorElement() ?? this.#host.nativeElement;
		// A late opening (enter delay, debounced action) must not show a tooltip for a trigger that is gone meanwhile
		if (trigger.checkVisibility?.() === false) {
			// forget the rejected opening, or hovering the trigger once shown would write the same action and open nothing
			this.#action.set(null);
			return;
		}
		const position = this.legacyPositionBuilder();
		const overlayRef = this.prepareOverlay();
		overlayRef.updatePositionStrategy(position);
		const portal = new ComponentPortal(LuTooltipPanelComponent);
		const ref = overlayRef.attach(portal);
		this.#panel = displayed ? ref.instance : undefined;
		// `aria-describedby` still reads the content of a hidden element
		overlayRef.overlayElement.style.visibility = displayed ? '' : 'hidden';
		ref.instance.enterDelay.set(this.tooltipEnterDelay());
		position.positionChanges
			.pipe(
				takeUntilDestroyed(this.#destroyRef),
				map(({ connectionPair }) => connectionPair),
				startWith(position.positions[0]),
			)
			.subscribe(({ overlayX, overlayY }) => {
				ref.instance.setPanelPosition(overlayX, overlayY);
			});

		if (this.tooltipContent()) {
			this.#effectRef = ɵeffectWithDeps(
				[this.tooltipContent],
				(content) => {
					ref.instance.content.set(content);
				},
				{ injector: this.#injector },
			);
		} else if (this.tooltipWhenEllipsis()) {
			ref.instance.content.set(this.#host.nativeElement.innerText);
		} else {
			ref.instance.content.set('');
		}

		ref.instance.mouseLeave$.pipe(takeUntilDestroyed(ref.instance.destroyRef)).subscribe(() => this.#action.set('close'));
		ref.instance.mouseEnter$.pipe(takeUntilDestroyed(ref.instance.destroyRef)).subscribe(() => this.#action.set('open'));

		this.#closeWhenTriggerHidden(trigger);
	}

	// An element that leaves from under a still pointer receives no mouseleave. A trigger hidden,
	// detached or moved away while its tooltip is displayed would otherwise keep the tooltip open
	// where the trigger was: e.g. the element dragged by the CDK, which it moves out of the viewport
	// (`position: fixed; left: -999em`) for the whole drag, so that it stays rendered.
	// Unlike a ResizeObserver, an IntersectionObserver also notifies for an inline trigger, whose content
	// box is always empty, and for a trigger moved without being resized.
	// Disconnected on every detachment of the overlay, see prepareOverlay.
	#closeWhenTriggerHidden(trigger: HTMLElement): void {
		this.#triggerVisibilityObserver?.disconnect();
		this.#triggerVisibilityObserver = new IntersectionObserver((entries) => {
			// A `display: contents` trigger never intersects: it has no box of its own
			const outOfViewport = !entries.at(-1)?.isIntersecting && trigger.getClientRects().length > 0;
			if (outOfViewport || trigger.checkVisibility?.() === false) {
				this.#action.set(null);
				this.closeTooltip();
			}
		});
		this.#triggerVisibilityObserver.observe(trigger);
	}

	private closeTooltip(): void {
		if (this.overlayRef) {
			this.overlayRef.detach();
		}
		this.#effectRef?.destroy();
	}

	private setAccessibilityProperties(tabindex: number | null): void {
		if (this.#resolveTriggerAnchorElement()) {
			return;
		}

		if (tabindex === null) {
			this.#renderer.removeAttribute(this.#host.nativeElement, 'tabindex');
			return;
		}

		if (!this.tooltipWhenEllipsis() && !this.tooltipOnlyForDisplay()) {
			this.prepareOverlay();
		}

		const tag = this.#host.nativeElement.tagName.toLowerCase();
		const nativelyFocusableTags = ['a', 'button', 'input', 'select', 'textarea'];
		const isNativelyFocusableTag = nativelyFocusableTags.includes(tag);

		const hasATabIndex = this.#host.nativeElement.getAttribute('tabindex') !== null;

		if (!isNativelyFocusableTag && !hasATabIndex) {
			this.#renderer.setAttribute(this.#host.nativeElement, 'tabindex', tabindex.toString());
		}

		if (!isNativelyFocusableTag && !this.tooltipWhenEllipsis() && !this.tooltipOnlyForDisplay()) {
			this.#renderer.setAttribute(this.#host.nativeElement, 'role', 'button');
		}
	}

	// Legacy position builder to handle existing position API
	private legacyPositionBuilder(): FlexibleConnectedPositionStrategy {
		const connectionPosition: OriginConnectionPosition = {
			originX: 'start',
			originY: 'top',
		};

		// Position
		const position = this.tooltipPosition();
		if (position === 'above') {
			connectionPosition.originY = 'top';
		} else if (position === 'below') {
			connectionPosition.originY = 'bottom';
		} else if (position === 'before') {
			connectionPosition.originX = 'start';
		} else if (position === 'after') {
			connectionPosition.originX = 'end';
		}

		// Alignment
		if (position === 'above' || position === 'below') {
			connectionPosition.originX = 'center';
		} else {
			connectionPosition.originY = 'center';
		}

		const overlayPosition: OverlayConnectionPosition = {
			overlayX: 'start',
			overlayY: 'top',
		};

		if (position === 'above' || position === 'below') {
			overlayPosition.overlayX = connectionPosition.originX;
			overlayPosition.overlayY = position === 'above' ? 'bottom' : 'top';
		} else {
			overlayPosition.overlayX = position === 'before' ? 'end' : 'start';
			overlayPosition.overlayY = connectionPosition.originY;
		}

		return this.#overlay
			.position()
			.flexibleConnectedTo(this.#resolveAnchor())
			.withViewportMargin(getPushPanelViewportMargin(this.#host.nativeElement))
			.withPositions([
				{
					originX: connectionPosition.originX,
					originY: connectionPosition.originY,
					overlayX: overlayPosition.overlayX,
					overlayY: overlayPosition.overlayY,
				},
				{
					originX: connectionPosition.originX,
					originY: this.invertVerticalPos(connectionPosition.originY),
					overlayX: overlayPosition.overlayX,
					overlayY: this.invertVerticalPos(overlayPosition.overlayY),
				},
				{
					originX: this.invertHorizontalPos(connectionPosition.originX),
					originY: connectionPosition.originY,
					overlayX: this.invertHorizontalPos(overlayPosition.overlayX),
					overlayY: overlayPosition.overlayY,
				},
				{
					originX: this.invertHorizontalPos(connectionPosition.originX),
					originY: this.invertVerticalPos(connectionPosition.originY),
					overlayX: this.invertHorizontalPos(overlayPosition.overlayX),
					overlayY: this.invertVerticalPos(overlayPosition.overlayY),
				},
			]);
	}

	#resolveAnchor(): FlexibleConnectedPositionStrategyOrigin {
		const anchor = this.tooltipAnchor();

		if (isNil(anchor)) {
			return this.#host;
		} else if ('getElementRef' in anchor) {
			return anchor.getElementRef();
		} else {
			return anchor;
		}
	}

	#resolveTriggerAnchorElement(): HTMLElement | null {
		const triggerAnchor = this.tooltipTriggerAnchor();

		if (isNil(triggerAnchor)) {
			return null;
		} else if (triggerAnchor instanceof HTMLElement) {
			return triggerAnchor;
		} else if ('getElementRef' in triggerAnchor) {
			return triggerAnchor.getElementRef().nativeElement as HTMLElement;
		} else {
			return triggerAnchor.nativeElement;
		}
	}

	private invertVerticalPos(y: VerticalConnectionPos): VerticalConnectionPos {
		if (y === 'top') {
			return 'bottom';
		} else if (y === 'bottom') {
			return 'top';
		}
		return y;
	}

	private invertHorizontalPos(x: HorizontalConnectionPos): HorizontalConnectionPos {
		if (x === 'end') {
			return 'start';
		} else if (x === 'start') {
			return 'end';
		}
		return x;
	}
}
