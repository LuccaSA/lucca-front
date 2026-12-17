import { ConnectedPosition, ConnectionPositionPair, FlexibleConnectedPositionStrategyOrigin, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	Injector,
	input,
	InputSignalWithTransform,
	linkedSignal,
	model,
	OnDestroy,
	output,
	Provider,
	Renderer2,
	signal,
	TemplateRef,
	Type,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { getPushPanelViewportMargin, intlInputOptions, isNotNil, luBooleanAttribute, luNumberAttribute } from '@lucca-front/ng/core';
import { combineLatest, debounce, filter, map, merge, Subject, switchMap, take, timer } from 'rxjs';
import { PopoverContentComponent } from './content/popover-content/popover-content.component';
import { LU_POPOVER2_LOCATION, POPOVER_CONFIG, PopoverConfig, PopoverLocation } from './popover-tokens';
import { LU_POPOVER2_TRANSLATIONS } from './popover2.translate';

export type PopoverPosition = 'above' | 'below' | 'before' | 'after';

export interface PopoverOpenOptions {
	/** Prevents focusing the close button (or first focusable element) when the popover opens. */
	disableCloseButtonFocus?: boolean;
	/** Prevents giving the focus back to the trigger element when the popover closes. */
	disableInitialTriggerFocus?: boolean;
}

let nextId = 0;

const defaultPositionPairs: Record<PopoverPosition, ConnectionPositionPair> = {
	above: new ConnectionPositionPair(
		{ originX: 'center', originY: 'top' },
		{
			overlayX: 'center',
			overlayY: 'bottom',
		},
	),
	below: new ConnectionPositionPair(
		{ originX: 'center', originY: 'bottom' },
		{
			overlayX: 'center',
			overlayY: 'top',
		},
	),
	before: new ConnectionPositionPair(
		{ originX: 'start', originY: 'center' },
		{
			overlayX: 'end',
			overlayY: 'center',
		},
	),
	after: new ConnectionPositionPair(
		{ originX: 'end', originY: 'center' },
		{
			overlayX: 'start',
			overlayY: 'center',
		},
	),
};

@Directive({
	selector: '[luPopover2]',
	host: {
		'[attr.aria-expanded]': 'opened()',
		'[attr.aria-controls]': 'opened() ? ariaControls : null',
		'(click)': 'onMouseClick()',
		'(mouseleave)': 'onMouseLeave()',
		'(focus)': 'onFocus()',
		'(mouseenter)': 'onMouseEnter()',
		'(keydown.Tab)': 'focusBackToContent($event)',
		'(keydown.Shift.Tab)': 'focusOutBefore()',
		'(focusout)': 'onFocusOut($event)',
	},
	exportAs: 'luPopover2',
})
export class PopoverDirective implements OnDestroy {
	readonly overlay = inject(Overlay);

	readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

	#injector = inject(Injector);

	#destroyRef = inject(DestroyRef);

	#renderer = inject(Renderer2);

	readonly intl = input(...intlInputOptions(LU_POPOVER2_TRANSLATIONS));

	readonly luPopover2 = input<TemplateRef<unknown> | Type<unknown>>();

	readonly luPopoverPosition = input<PopoverPosition | null>(null);

	readonly luPopoverMaxBlockSize = input<string | null>(null);

	readonly luPopoverMaxInlineSize = input<string | null>(null);

	readonly overlayScrollStrategy = input<'reposition' | 'block' | 'close'>('reposition');

	readonly luPopoverDisabledInput = input(false, { transform: luBooleanAttribute, alias: 'luPopoverDisabled' });

	readonly luPopoverTrigger = model<'click' | 'click+hover' | 'hover+focus'>('click');

	readonly customPositionsInput = input<ConnectionPositionPair[] | null>(null, { alias: 'customPositions' });

	/**
	 * Removes close button entirely, this is bad for a11y but sometimes we want it.
	 */
	readonly luPopoverNoCloseButtonInput = input(false, { transform: luBooleanAttribute, alias: 'luPopoverNoCloseButton' });

	/**
	 * Allows to anchor the popover to another element instead of the trigger one
	 * for placement purpose
	 */
	readonly luPopoverAnchor = input<FlexibleConnectedPositionStrategyOrigin>(this.elementRef);

	/**
	 * Renders a transparent backdrop catching the outside click instead of letting it through to the page.
	 * Reserved for menu-like popovers (a filter dropdown, where the click that closes the panel shouldn't
	 * also hit what's underneath): a description popover must stay non-blocking, see #5012.
	 */
	readonly luPopoverBackdrop = input(false, { transform: luBooleanAttribute });

	/**
	 * POC: where the popover is rendered in the DOM, see `PopoverLocation`.
	 * Defaults to the `LU_POPOVER2_LOCATION` token, or `global`.
	 */
	readonly luPopoverLocation = input<PopoverLocation>(inject(LU_POPOVER2_LOCATION, { optional: true }) ?? 'global');

	/**
	 * Extra element(s) to treat as "inside" the popover for outside-pointer detection. Pointer events
	 * originating from them won't close the popover. Useful when an external control opens the popover
	 * (e.g. an input opening it on focus) and clicking it again should not trigger a close-then-reopen.
	 */
	readonly luPopoverIgnoredOutsidePointerTargets = input<HTMLElement | HTMLElement[] | null>(null);

	// We have to type these two for Compodoc to find the right type and tell Storybook these aren't strings
	readonly luPopoverOpenDelay: InputSignalWithTransform<number, number | `${number}`> = input(300, { transform: luNumberAttribute });

	readonly luPopoverCloseDelay: InputSignalWithTransform<number, number | `${number}`> = input(100, { transform: luNumberAttribute });

	readonly luPopoverPositionRef = linkedSignal(() => this.luPopoverPosition() || 'above');

	readonly open$ = new Subject<'focus' | 'click' | 'hover'>();

	readonly close$ = new Subject<void>();

	readonly luPopoverClosed = output<void>();

	readonly luPopoverOpened = output<void>();

	readonly content = linkedSignal(() => this.luPopover2());
	readonly luPopoverDisabled = linkedSignal(() => this.luPopoverDisabledInput());
	readonly customPositions = linkedSignal(() => this.customPositionsInput());
	readonly luPopoverNoCloseButton = linkedSignal(() => this.luPopoverNoCloseButtonInput());

	#listenToMouseLeave = false;
	#listenToMouseEnter = true;
	#skipNextFocus = false;

	#overlayRef: OverlayRef;

	#componentRef?: PopoverContentComponent;

	positionPairs: Record<PopoverPosition, ConnectionPositionPair> = defaultPositionPairs;

	readonly opened = signal(false);

	readonly ariaControls = `popover-content-${nextId++}`;

	#screenReaderDescription?: HTMLSpanElement;

	// For when we need to extend this popover and add some extra providers to the panel
	protected additionalProviders: Provider[] = [];

	constructor() {
		combineLatest([toObservable(this.luPopoverOpenDelay), toObservable(this.luPopoverCloseDelay), toObservable(this.luPopoverTrigger)])
			.pipe(
				filter(([, , trigger]) => {
					return trigger.includes('hover') || trigger.includes('focus');
				}),
				switchMap(([openDelay, closeDelay]) => {
					return merge(this.open$.pipe(map((type) => ['open', type])), this.close$.pipe(map(() => ['close']))).pipe(
						debounce(([event]) => {
							return timer(event === 'open' ? openDelay : closeDelay);
						}),
					);
				}),
				takeUntilDestroyed(this.#destroyRef),
			)
			.subscribe(([event, type]: ['open' | 'close', 'focus' | 'click' | 'hover']) => {
				if (event === 'open') {
					this.openPopover({ disableCloseButtonFocus: true, disableInitialTriggerFocus: type === 'hover' });
					this.#listenToMouseLeave = type !== 'click';
					// POC: inline, the content follows the trigger in the DOM: no need to explain how to reach it.
					if (type === 'focus' && !this.#screenReaderDescription && !this.#isInline()) {
						this.#screenReaderDescription = this.#renderer.createElement('span') as HTMLSpanElement;
						this.#screenReaderDescription.innerText = this.intl().screenReaderDescription;
						this.#renderer.addClass(this.#screenReaderDescription, 'pr-u-mask');
						this.#renderer.appendChild(this.elementRef.nativeElement, this.#screenReaderDescription);
					}
				} else if (this.opened()) {
					// POC: focus came back during the close delay (Tab out, then Shift+Tab back in): interest regained.
					if (this.#isInline() && this.luPopoverTrigger().includes('focus') && this.#keepsFocus(document.activeElement)) {
						return;
					}
					// POC: focus already moved on (Tab out): don't pull it back to the trigger.
					const focusMovedAway =
						this.#isInline() &&
						!this.elementRef.nativeElement.contains(document.activeElement) &&
						!this.#overlayRef?.hostElement.contains(document.activeElement) &&
						(document.activeElement !== document.body || !document.hasFocus());
					this.#componentRef?.close({ restoreFocus: !focusMovedAway });
					this.#listenToMouseEnter = true;
				}
			});
	}

	ngOnDestroy(): void {
		this.#componentRef?.close();
	}

	onMouseEnter() {
		if (this.#listenToMouseEnter && this.luPopoverTrigger().includes('hover')) {
			this.open$.next('hover');
			this.#listenToMouseLeave = true;
		}
	}

	onFocus() {
		if (this.luPopoverTrigger().includes('focus')) {
			if (this.#skipNextFocus) {
				this.#skipNextFocus = false;
			} else {
				this.open$.next('focus');
				this.#listenToMouseLeave = true;
				this.#skipNextFocus = true;
			}
		}
	}

	onMouseLeave() {
		if (this.#listenToMouseLeave && this.luPopoverTrigger().includes('hover')) {
			this.close$.next();
			this.#listenToMouseEnter = true;
		}
	}

	onMouseClick(): void {
		// Enter and Space on a button fire a click too: without the click trigger, it belongs to the trigger's own action
		if (!this.luPopoverTrigger().includes('click')) {
			return;
		}
		if (this.opened()) {
			this.#componentRef?.close();
			this.#listenToMouseLeave = true;
		} else {
			this.openPopover();
			this.#listenToMouseLeave = false;
			this.#listenToMouseEnter = false;
		}
	}

	close(): void {
		if (this.opened()) {
			this.#componentRef?.close();
			this.#listenToMouseLeave = true;
		}
	}

	openPopover(options?: PopoverOpenOptions): void;
	/**
	 * @deprecated The boolean signature is kept only for backward compatibility. `withBackdrop` is now ignored
	 * (the popover no longer creates a blocking backdrop). Prefer `openPopover({ disableCloseButtonFocus, disableInitialTriggerFocus })`.
	 */
	openPopover(withBackdrop?: boolean, disableCloseButtonFocus?: boolean, disableInitialTriggerFocus?: boolean): void;
	openPopover(optionsOrWithBackdrop?: PopoverOpenOptions | boolean, disableCloseButtonFocusArg?: boolean, disableInitialTriggerFocusArg?: boolean): void {
		// New options-object form vs deprecated boolean form. With the boolean form the first
		// positional argument is the now-ignored `withBackdrop`, so the focus flags shift by one.
		const options: PopoverOpenOptions =
			typeof optionsOrWithBackdrop === 'object' && optionsOrWithBackdrop !== null
				? optionsOrWithBackdrop
				: { disableCloseButtonFocus: disableCloseButtonFocusArg, disableInitialTriggerFocus: disableInitialTriggerFocusArg };
		const disableCloseButtonFocus = options.disableCloseButtonFocus ?? false;
		const disableInitialTriggerFocus = options.disableInitialTriggerFocus ?? false;
		const content = this.content();

		if (!this.opened() && !this.luPopoverDisabled() && isNotNil(content)) {
			this.opened.set(true);
			this.luPopoverOpened.emit();
			// The CDK pushes an overlay back from the bottom / end edge by the sum of both margins,
			// so these sides get 0 to end up with the same 12px gap as the top / start ones.
			const viewportMargin = getPushPanelViewportMargin(this.elementRef.nativeElement, 12);
			this.#overlayRef = this.overlay.create({
				positionStrategy: this.overlay
					.position()
					.flexibleConnectedTo(this.luPopoverAnchor())
					.withViewportMargin({ ...viewportMargin, bottom: 0, end: viewportMargin.end - 12 })
					.withPositions(this.customPositions() || this.#buildPositions())
					.withGrowAfterOpen(true)
					// POC: at runtime the CDK inserts the host right after an Element, but its public type only allows
					// 'global' | 'inline' | { type: 'parent', element }: relying on it means relying on undocumented behavior.
					.withPopoverLocation(this.luPopoverLocation() === 'inline' ? (this.#inlineInsertionPoint() as unknown as 'inline') : 'global'),
				scrollStrategy: this.overlay.scrollStrategies[this.overlayScrollStrategy() ?? 'reposition'](),
				// No blocking backdrop by default: outside interactions are handled via outsidePointerEvents() below.
				hasBackdrop: this.luPopoverBackdrop(),
				backdropClass: this.luPopoverBackdrop() ? 'cdk-overlay-transparent-backdrop' : '',
				disposeOnNavigation: true,
			});
			// Close on outside interaction WITHOUT a blocking backdrop that would
			// intercept pointer events on the rest of the page.
			this.#overlayRef
				.outsidePointerEvents()
				.pipe(takeUntilDestroyed(this.#destroyRef))
				.subscribe((event) => {
					// Re-opening from the trigger (or from the anchor element, which may be a wrapper
					// containing other interactive parts), as well as from explicitly ignored external
					// controls, is handled by their own open handlers (e.g. the click() HostListener or
					// an input opening on focus). Ignore those here, otherwise we'd close on pointerdown
					// then immediately reopen on click.
					// `event.target` is retargeted to the shadow host when the trigger lives in a shadow root.
					const target = event.composedPath()[0] ?? event.target;
					if (
						target instanceof Node &&
						(this.elementRef.nativeElement.contains(target) || this.#anchorElement?.contains(target) || this.#isIgnoredOutsidePointerTarget(target) || this.#isInsideOverlayStackedAbove(target))
					) {
						return;
					}
					this.#componentRef?.close();
					this.#listenToMouseLeave = true;
				});
			const config: PopoverConfig = {
				content: content,
				ref: this.#overlayRef,
				contentId: this.ariaControls,
				triggerElement: this.elementRef.nativeElement,
				maxBlockSize: this.luPopoverMaxBlockSize(),
				maxInlineSize: this.luPopoverMaxInlineSize(),
				disableCloseButtonFocus: disableCloseButtonFocus,
				disableInitialTriggerFocus: disableInitialTriggerFocus,
				// POC: the close button let keyboard users get back from a content rendered far from its trigger.
				// Inline, the trigger is right before the content and already closes it.
				noCloseButton: this.luPopoverNoCloseButton() || this.#isInline(),
				location: this.#isInline() ? 'inline' : 'global',
			};
			this.#overlayRef.hostElement.addEventListener('focusout', (event) => this.onFocusOut(event));
			this.#componentRef = this.#overlayRef.attach(
				new ComponentPortal(
					PopoverContentComponent,
					// No ViewContainerRef: the host must be created in the HTML namespace, even when the trigger is an SVG element
					null,
					Injector.create({
						parent: this.#injector,
						providers: [{ provide: POPOVER_CONFIG, useValue: config }, { provide: PopoverContentComponent, useValue: this.#componentRef }, ...this.additionalProviders],
					}),
				),
			).instance;
			// On tooltip leave => trigger close
			this.#componentRef.mouseLeave$.pipe(takeUntilDestroyed(this.#componentRef.destroyRef), takeUntilDestroyed(this.#destroyRef)).subscribe(() => this.close$.next());
			// On tooltip enter => trigger open to keep it opened
			this.#componentRef.mouseEnter$.pipe(takeUntilDestroyed(this.#componentRef.destroyRef), takeUntilDestroyed(this.#destroyRef)).subscribe(() => this.open$.next('hover'));
			this.#componentRef.closed$.pipe(take(1), takeUntilDestroyed(this.#componentRef.destroyRef), takeUntilDestroyed(this.#destroyRef)).subscribe(() => {
				this.opened.set(false);
				// Replaces any open still pending in the debounce, e.g. from the mouseenter a tap fires on the panel
				this.close$.next();
				this.#skipNextFocus = false;
				this.luPopoverClosed.emit();
				this.#listenToMouseLeave = false;
				if (this.#screenReaderDescription) {
					this.#screenReaderDescription.remove();
					this.#screenReaderDescription = undefined;
				}
			});
		}
	}

	focusBackToContent(event: Event): void {
		// Inline, the content follows the trigger in the DOM: the native Tab order already enters it.
		if (this.opened() && !this.#isInline()) {
			event.preventDefault();
			this.#componentRef?.grabFocus();
		}
	}

	/**
	 * POC, inline `hover+focus` only: like interest invokers, interest is lost once neither the trigger nor
	 * the popover has focus or hover. Goes through `close$`, so the close delay applies.
	 */
	onFocusOut(event: FocusEvent): void {
		if (!this.opened() || !this.#isInline() || !this.luPopoverTrigger().includes('focus')) {
			return;
		}
		if (this.#keepsFocus(event.relatedTarget as Node | null)) {
			return;
		}
		const trigger = this.elementRef.nativeElement;
		const host = this.#overlayRef?.hostElement;
		if (trigger.matches(':hover') || host?.matches(':hover')) {
			return;
		}
		this.close$.next();
	}

	/**
	 * POC: whether focus on this element keeps the popover's interest: inside the trigger, the popover,
	 * or an overlay stacked above it (e.g. a dialog opened from the popover's content).
	 */
	#keepsFocus(element: Node | null): boolean {
		if (!element) {
			return false;
		}
		return this.elementRef.nativeElement.contains(element) || !!this.#overlayRef?.hostElement.contains(element) || this.#isInsideOverlayStackedAbove(element);
	}

	focusOutBefore(): void {
		if (this.opened() && this.luPopoverTrigger().includes('focus')) {
			this.#componentRef?.close();
		}
	}

	updatePosition() {
		this.#overlayRef?.updatePosition();
	}

	/**
	 * Whether the pointer event comes from an overlay stacked above this popover — typically one the
	 * popover's own content opened: a select panel, a dialog, a date picker.
	 *
	 * CDK's outside-click dispatcher walks the attached overlays from the topmost down and only stops
	 * at one that listens to `outsidePointerEvents` itself. Overlays that don't (every CDK dialog and
	 * every plain connected overlay) are skipped, so the event reaches this popover — which, knowing
	 * only its own element, reads it as a click outside and closes, destroying the content that owns
	 * the overlay the user was actually interacting with. Anything rendered above us in the overlay
	 * container is therefore treated as inside: the overlay it belongs to handles its own dismissal.
	 *
	 * Overlay hosts (and the backdrops inserted right before them) are all direct children of the
	 * overlay container, so "stacked above" is just their DOM order inside it.
	 */
	#isInsideOverlayStackedAbove(target: Node): boolean {
		const host = this.#overlayRef?.hostElement;
		if (!host) {
			return false;
		}
		if (this.#isInline()) {
			// POC: inline, the host's parent is the trigger's parent, not the overlay container, so DOM order
			// tells nothing. Any other overlay host is treated as stacked above, unless it contains this
			// popover (a dialog the popover was opened from): clicking there is a real outside click.
			const element = target instanceof Element ? target : target.parentElement;
			const targetHost = element?.closest('.cdk-overlay-popover, .cdk-overlay-container > *');
			return !!targetHost && targetHost !== host && !targetHost.contains(host);
		}
		const overlayContainer = host.parentElement;
		if (!overlayContainer) {
			return false;
		}
		const targetOverlay = Array.from(overlayContainer.children).find((child) => child.contains(target));
		return !!targetOverlay && targetOverlay !== host && !!(host.compareDocumentPosition(targetOverlay) & Node.DOCUMENT_POSITION_FOLLOWING);
	}

	/**
	 * Whether the popover is actually rendered inline: the CDK falls back to the overlay container when the
	 * browser doesn't support popovers, or when the app opts out of them (`usePopover: false`).
	 */
	#isInline(): boolean {
		// parentNode, not parentElement: right under a shadow root, the inline host's parent is the shadow root itself.
		const parent = this.#overlayRef?.hostElement.parentNode;
		return !!parent && !(parent instanceof Element && parent.classList.contains('cdk-overlay-container'));
	}

	/**
	 * POC: the element the popover host is inserted after, when inline.
	 * - The trigger, not the anchor: the content follows what the user interacted with.
	 * - Outside any SVG: an HTML element inside an SVG isn't rendered (Firefox, WebKit).
	 * - Outside any editable area: editors (Lexical…) remove nodes they don't own.
	 */
	#inlineInsertionPoint(): Element {
		let point: Element = this.elementRef.nativeElement;
		const editable = point.parentElement?.closest('[contenteditable]:not([contenteditable="false"])');
		if (editable) {
			point = editable;
		}
		let svg = point instanceof SVGElement ? point.ownerSVGElement : null;
		while (svg?.ownerSVGElement) {
			svg = svg.ownerSVGElement;
		}
		return svg ?? point;
	}

	#isIgnoredOutsidePointerTarget(target: Node): boolean {
		const ignored = this.luPopoverIgnoredOutsidePointerTargets();
		if (!ignored) {
			return false;
		}
		return (Array.isArray(ignored) ? ignored : [ignored]).some((element) => element.contains(target));
	}

	/**
	 * Resolves the anchor to its native element, when it is one. The anchor can be an ElementRef,
	 * an Element or a plain coordinate (Point); only element-based anchors can contain a pointer target.
	 */
	get #anchorElement(): Element | null {
		const anchor = this.luPopoverAnchor();
		if (anchor instanceof ElementRef) {
			return anchor.nativeElement as Element;
		}
		if (anchor instanceof Element) {
			return anchor;
		}
		return null;
	}

	#buildPositions(): ConnectedPosition[] {
		const opposite: Record<PopoverPosition, PopoverPosition> = {
			before: 'after',
			after: 'before',
			above: 'below',
			below: 'above',
		};
		// Once we have opposite, what's remaining?
		const remaining: Record<PopoverPosition, PopoverPosition[]> = {
			before: ['above', 'below'],
			after: ['above', 'below'],
			above: ['before', 'after'],
			below: ['before', 'after'],
		};
		return [this.positionPairs[this.luPopoverPositionRef()], this.positionPairs[opposite[this.luPopoverPositionRef()]], ...remaining[this.luPopoverPositionRef()].map((r) => this.positionPairs[r])];
	}
}
