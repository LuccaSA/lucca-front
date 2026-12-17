import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { afterNextRender, DOCUMENT, EnvironmentInjector, ErrorHandler, inject, Injectable, Injector, Renderer2 } from '@angular/core';
import { merge, take } from 'rxjs';
import { filter, switchMap, takeUntil } from 'rxjs/operators';
import { LuDialogConfig, LuDialogData, LuDialogRef, LuDialogResult } from './model';
import { DISMISSED_VALUE } from './model/dialog-ref';
import { NonModalDialogContainerComponent } from './non-modal-dialog-container.component';

@Injectable()
export class LuDialogService {
	#cdkDialog = inject(Dialog);

	#overlay = inject(Overlay);

	#injector = inject(Injector);

	#environmentInjector = inject(EnvironmentInjector);

	#document = inject(DOCUMENT);

	#errorHandler = inject(ErrorHandler);

	open<C, TData = LuDialogData<C>>(config: LuDialogConfig<C, NoInfer<TData>>): LuDialogRef<C, TData> {
		// Assigned synchronously inside the `providers` callback below, which CDK calls during `Dialog.open()`.
		let luDialogRef!: LuDialogRef<C, TData>;
		let modeClasses: string[] = [];
		switch (config.mode) {
			case 'drawer':
				modeClasses = ['mod-drawer'];
				break;
			case 'fancy':
				modeClasses = ['mod-fancy'];
				break;
			case 'sheet':
				modeClasses = ['mod-drawer', 'mod-fromBottom', 'mod-sheet'];
				break;
			case 'drawer-from-bottom':
				modeClasses = ['mod-drawer', 'mod-fromBottom'];
				break;
		}
		const focusFallback = this.#popoverTriggerOfFocusedElement();

		// Built explicitly (rather than left to CDK's default) so we can force a re-check below.
		const scrollStrategy = config.cdkConfigOverride?.scrollStrategy ?? this.#overlay.scrollStrategies.block();

		const cdkRef = this.#cdkDialog.open(config.content, {
			ariaModal: config.modal ?? true,
			hasBackdrop: config.modal ?? true,
			// Without a backdrop, the page stays usable: Tab and assistive technologies have to reach it too
			...(config.modal === false ? { container: NonModalDialogContainerComponent } : {}),
			data: 'data' in config ? config.data : null,
			disableClose: true,
			closeOnDestroy: true,
			role: config.alert ? 'alertdialog' : 'dialog',
			restoreFocus: true,
			backdropClass: 'dialog_backdrop',
			panelClass: [
				'dialog',
				`mod-${config.size || 'M'}`,
				...modeClasses,
				...(config.surfaceDefault ? ['mod-surfaceDefault'] : []),
				...(config.zone ? ['mod-zone'] : []),
				...(config.panelClasses || []),
			],

			ariaLabel: config.ariaLabel,
			// Handle manually
			closeOnOverlayDetachments: false,
			// If focus is first-input, focus dialog and let the component do the rest
			// Else, just set it to config value or default to first-tabbable
			autoFocus: config.autoFocus === 'first-input' ? 'dialog' : (config.autoFocus ?? 'first-tabbable'),
			templateContext: () => ({ dialogRef: luDialogRef }),
			injector: this.#injector,
			scrollStrategy,
			providers: (ref: DialogRef<LuDialogResult<C>, C>) => {
				luDialogRef = new LuDialogRef(ref, config, this.#errorHandler);
				return [
					{
						provide: LuDialogRef,
						useValue: luDialogRef,
					},
				];
			},
			...(config.cdkConfigOverride || {}),
		});

		// Re-check once the view is stable: block strategy only locks scroll if the page already
		// overflows at attach time, which can miss for dialogs opened asynchronously (e.g. via a route).
		// With `provideLuDialog()` on a directive, `#injector` is the trigger's node injector.
		// A `lu-dropdown-action` trigger is already destroyed by this click: `afterNextRender` on it would throw `NG0911`.
		afterNextRender(
			() => {
				// A dialog closed in between has already released the scroll: enabling it again would lock the page.
				if (cdkRef.overlayRef.hasAttached()) {
					scrollStrategy.enable();
				}
			},
			{ injector: this.#environmentInjector },
		);

		if (cdkRef.componentRef) {
			const renderer = cdkRef.componentRef.injector.get(Renderer2);
			renderer.setStyle(cdkRef.componentRef.location.nativeElement, 'display', 'contents');
		}

		if (!config.alert) {
			// Setup close listeners on backdrop click and escape key by ourselves so we can hook the `canClose` method to it.
			merge(cdkRef.backdropClick, cdkRef.keydownEvents.pipe(filter((e) => e.key === 'Escape' && !e.defaultPrevented)))
				.pipe(
					filter(() => config.canCloseWithBackdrop ?? true),
					switchMap(() => luDialogRef.canDismiss$().pipe(take(1))),
					takeUntil(luDialogRef.closed$),
				)
				.subscribe((canClose) => {
					if (canClose) {
						luDialogRef.detachSubscription?.unsubscribe();
						cdkRef.close(DISMISSED_VALUE);
					}
				});
		}

		if (focusFallback) {
			// The popover the dialog was opened from has closed meanwhile, taking the element that had the focus with it:
			// the focus goes back to the popover's trigger instead of being lost.
			cdkRef.closed.pipe(take(1)).subscribe(() => {
				const focused = this.#document.activeElement;
				if ((!focused || focused === this.#document.body) && !focusFallback.focusedElement.isConnected && focusFallback.trigger.isConnected) {
					focusFallback.trigger.focus();
				}
			});
		}

		return luDialogRef;
	}

	/** The focused element, when it is inside a popover, and the trigger of that popover */
	#popoverTriggerOfFocusedElement(): { focusedElement: Element; trigger: HTMLElement } | null {
		const focusedElement = this.#document.activeElement;
		// Matched through the DOM rather than an import, to keep the popover out of the dialog bundle
		const popoverId = focusedElement?.closest('lu-popover-content')?.id;
		const trigger = popoverId ? this.#document.querySelector<HTMLElement>(`[aria-controls="${popoverId}"]`) : null;
		return focusedElement && trigger ? { focusedElement, trigger } : null;
	}
}
