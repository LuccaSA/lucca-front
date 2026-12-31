import { CdkObserveContent } from '@angular/cdk/observers';
import { afterNextRender, AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, Injector, input, OnDestroy, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ButtonComponent } from '@lucca-front/ng/button';
import { intlInputOptions, PortalDirective } from '@lucca-front/ng/core';
import { IconComponent } from '@lucca-front/ng/icon';
import { filter, ReplaySubject, Subject } from 'rxjs';
import { PopoverFocusTrap } from '../../popover-focus-trap';
import { POPOVER_CONFIG } from '../../popover-tokens';
import { LU_POPOVER2_TRANSLATIONS } from '../../popover.translate';

/** Attributes that can make an element of the panel focusable or not. */
const FOCUSABILITY_ATTRIBUTES = ['disabled', 'tabindex', 'inert', 'hidden', 'href', 'contenteditable'];

@Component({
	selector: 'lu-popover-content',
	imports: [ButtonComponent, IconComponent, CdkObserveContent, PortalDirective],
	templateUrl: './popover-content.component.html',
	styleUrl: './popover-content.component.scss',
	host: {
		'[attr.id]': 'contentId',
		'(mouseenter)': 'mouseEnter()',
		'(mouseleave)': 'mouseLeave()',
	},
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverContentComponent implements AfterViewInit, OnDestroy {
	readonly intl = input(...intlInputOptions(LU_POPOVER2_TRANSLATIONS));

	#elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

	readonly config = inject(POPOVER_CONFIG);

	readonly destroyRef = inject(DestroyRef);

	contentId = this.config.contentId;

	content = this.config.content;

	#focusManager = new PopoverFocusTrap(this.#elementRef.nativeElement, this.config.triggerElement, inject(Injector));

	readonly closed$ = new Subject<void>();

	/** Whether the focus can enter the panel, emitted once rendered then each time the content or its focusability changes. */
	readonly canReceiveFocus$ = new ReplaySubject<boolean>(1);

	contentChangedDebounceTime = 100;

	readonly mouseEnter$ = new Subject<void>();

	mouseEnter(): void {
		this.mouseEnter$.next();
	}

	readonly mouseLeave$ = new Subject<void>();

	mouseLeave(): void {
		this.mouseLeave$.next();
	}

	constructor() {
		afterNextRender(() => {
			this.#updateCanReceiveFocus();
			// `cdkObserveContent` ignores attributes: a button that gets disabled would go unnoticed
			const observer = new MutationObserver(() => this.#updateCanReceiveFocus());
			observer.observe(this.#elementRef.nativeElement, { attributeFilter: FOCUSABILITY_ATTRIBUTES, subtree: true });
			this.destroyRef.onDestroy(() => observer.disconnect());
		});

		// Escape is routed by CDK's keyboard dispatcher rather than listened to on `window`, so only the
		// topmost overlay reacts to it: a select panel, a dialog or a bottom sheet opened from inside the
		// popover consumes its own Escape, and the popover no longer closes underneath it.
		this.config.ref
			.keydownEvents()
			.pipe(
				filter((event) => event.key === 'Escape'),
				takeUntilDestroyed(),
			)
			.subscribe(() => this.close());
	}

	contentChanged() {
		this.config.ref.updatePosition();
		this.#updateCanReceiveFocus();
	}

	#updateCanReceiveFocus(): void {
		this.canReceiveFocus$.next(this.#focusManager.canReceiveFocus());
	}

	ngOnDestroy(): void {
		this.#destroyEvents();
		this.#focusManager.destroy();
	}

	ngAfterViewInit(): void {
		this.#focusManager.attachAnchors();
		if (!this.config.disableCloseButtonFocus) {
			void this.#focusManager.focusInitialElementWhenReady();
		}
	}

	/** Moves the focus into the panel. Returns `false` when nothing in it can receive the focus. */
	grabFocus(): boolean {
		return this.#focusManager.focusInitialElement();
	}

	close(): void {
		// Focus goes back to the trigger, unless something outside the popover took it first, such as a dialog opened from it
		if (!this.config.disableInitialTriggerFocus && !this.#focusMovedElsewhere()) {
			this.config.triggerElement.focus();
		}
		// Tell the directive we're closed now
		this.#destroyEvents();
		// Detach overlay
		this.config.ref.dispose();
	}

	#focusMovedElsewhere(): boolean {
		const focused = this.#elementRef.nativeElement.ownerDocument.activeElement;
		return !!focused && focused !== focused.ownerDocument.body && !this.#elementRef.nativeElement.contains(focused) && focused !== this.config.triggerElement;
	}

	#destroyEvents(): void {
		this.closed$.next();
		this.closed$.complete();
		this.mouseEnter$.complete();
		this.mouseLeave$.complete();
		this.canReceiveFocus$.complete();
	}
}
