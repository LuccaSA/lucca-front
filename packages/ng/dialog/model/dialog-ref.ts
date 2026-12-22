import { DialogRef } from '@angular/cdk/dialog';
import { ErrorHandler } from '@angular/core';
import { isNotNil } from '@lucca-front/ng/core';
import { catchError, defer, isObservable, Observable, of, Subscription, take } from 'rxjs';
import { filter, map, takeUntil } from 'rxjs/operators';
import { LuDialogConfig, LuDialogData, LuDialogResult, LuDialogSize } from './dialog-config';

export const DISMISSED_VALUE = {} as const;

function isDismissed(v: unknown): v is typeof DISMISSED_VALUE {
	return v === DISMISSED_VALUE;
}

export class LuDialogRef<C = unknown, TData = LuDialogData<C>> {
	/**
	 * Instance of the component that's inside the dialog
	 */
	get instance(): C | null {
		return this.cdkRef.componentInstance;
	}

	/**
	 * Subscription to the detachments of the dialog
	 * This is used to close the dialog when it is detached
	 */
	detachSubscription: Subscription | null = null;

	/**
	 * Emits when the dialog is closed
	 *
	 * Emits either the output of result$ or undefined depending on how it has been closed
	 */
	closed$: Observable<LuDialogResult<C> | undefined> = this.cdkRef.closed.pipe(map((res): LuDialogResult<C> | undefined => (isDismissed(res) ? undefined : res)));

	/**
	 * Emits void when the dialog is dismissed
	 */
	dismissed$: Observable<void> = this.cdkRef.closed.pipe(
		filter((res) => res === DISMISSED_VALUE),
		map((): void => undefined),
	);

	/**
	 * Emits the result if it has a value that's not DISMISSED_VALUE
	 */
	result$: Observable<LuDialogResult<C>> = this.cdkRef.closed.pipe(filter((res): res is LuDialogResult<C> => !isDismissed(res)));

	constructor(
		public readonly cdkRef: DialogRef<LuDialogResult<C> | typeof DISMISSED_VALUE, C>,
		public readonly config: LuDialogConfig<C, TData>,
		private readonly errorHandler: ErrorHandler = new ErrorHandler(),
	) {
		this.#listenToDetachments();
	}

	dismiss(): void {
		this.#dismiss({ animated: true });
	}

	/**
	 * @internal
	 * Dismisses the dialog without its closing animation, for a teardown that cannot wait (e.g. a routed dialog whose route is left).
	 */
	dismissWithoutAnimation(): void {
		this.#dismiss({ animated: false });
	}

	#dismiss(options: { animated: boolean }): void {
		// A closing animation is under way: a teardown that cannot wait finishes that close at once
		if (this.#pendingClose) {
			if (!options.animated) {
				this.#close(this.#pendingClose);
			}
			return;
		}

		// If we can't dismiss this dialog box, just ignore the dismiss call.
		if (this.config.alert) {
			return;
		}

		this.canDismiss$()
			.pipe(take(1))
			.subscribe((close) => {
				if (close) {
					this.leave(DISMISSED_VALUE, options);
				}
			});
	}

	/**
	 * @internal
	 * Resolves whether the dialog can be dismissed, shared by every dismiss trigger (header button, escape key, backdrop click).
	 * A dialog rendering a template (e.g. a routed dialog) has no component instance, so it relies on `canDismiss`.
	 * A guard that fails, by throwing or with an error, is a veto: the error goes to the `ErrorHandler` and the dialog stays open.
	 */
	canDismiss$(): Observable<boolean> {
		return defer(() => {
			// Closing is already accepted and under way: running the guards again could repeat their side effects.
			if (this.#pendingClose) {
				return of(false);
			}

			let canClose: boolean | Observable<boolean> = true;

			if (isNotNil(this.instance)) {
				canClose = this.config.canClose?.(this.instance) ?? true;
			} else if (this.config.canDismiss) {
				canClose = this.config.canDismiss();
			}

			return isObservable(canClose) ? canClose : of(canClose);
		}).pipe(
			catchError((error: unknown) => {
				this.errorHandler.handleError(error);
				return of(false);
			}),
		);
	}

	close(res: LuDialogResult<C>): void {
		this.leave(res);
	}

	/**
	 * @internal
	 * Closes the dialog once the closing animations of its pane and backdrop (`.is-leaving`) are over: CDK removes the overlay at once on close, too early for any leave animation.
	 * Without an animation to wait for (none in the styles, or no Web Animations API), or with `animated: false`, it closes at once.
	 */
	leave(res: LuDialogResult<C> | typeof DISMISSED_VALUE, { animated = true }: { animated?: boolean } = {}): void {
		// Already closing, or already closed by CDK (`closeAll()`, history navigation…): nothing left to close
		if (this.#pendingClose || !this.cdkRef.containerInstance) {
			return;
		}
		// CDK would refuse to close: keep the dialog as it is, so a later close can still play the animation
		if (!this.#closePredicateAllows(res)) {
			return;
		}

		const elements = [this.cdkRef.overlayRef.overlayElement, this.cdkRef.overlayRef.backdropElement].filter(isNotNil);
		const pendingClose = { res, elements };
		this.#pendingClose = pendingClose;
		elements.forEach((element) => element.classList.add('is-leaving'));

		// Read after the class is set, so the closing animations are already in the list
		const animations = animated ? elements.flatMap((element) => (typeof element.getAnimations === 'function' ? element.getAnimations() : [])) : [];
		if (animations.length === 0) {
			this.#close(pendingClose);
			return;
		}
		void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => this.#close(pendingClose));
	}

	/** The close waiting for the end of the closing animations */
	#pendingClose: { res: LuDialogResult<C> | typeof DISMISSED_VALUE; elements: HTMLElement[] } | null = null;

	#close({ res, elements }: { res: LuDialogResult<C> | typeof DISMISSED_VALUE; elements: HTMLElement[] }): void {
		// Already closed (by a teardown that could not wait, or by CDK)
		if (!this.cdkRef.containerInstance) {
			return;
		}
		this.detachSubscription?.unsubscribe();
		this.cdkRef.close(res);

		// Refused by CDK after all (`closePredicate` changed its mind during the animation): the dialog stays, as it was
		if (this.cdkRef.containerInstance) {
			elements.forEach((element) => element.classList.remove('is-leaving'));
			this.#pendingClose = null;
			this.#listenToDetachments();
		}
	}

	#closePredicateAllows(res: LuDialogResult<C> | typeof DISMISSED_VALUE): boolean {
		const { closePredicate } = this.cdkRef.config;
		return !closePredicate || closePredicate(res, this.cdkRef.config, this.cdkRef.componentInstance);
	}

	#listenToDetachments(): void {
		this.detachSubscription = this.cdkRef.overlayRef
			.detachments()
			.pipe(takeUntil(this.closed$))
			.subscribe(() => {
				this.cdkRef.close(DISMISSED_VALUE);
			});
	}

	resize(size: LuDialogSize): void {
		if (this.config.size === size) {
			return;
		}

		this.cdkRef.removePanelClass(`mod-${this.config.size || 'M'}`);
		this.cdkRef.addPanelClass(`mod-${size}`);
		this.config.size = size;
	}
}

export type LuDialogSelfRef<R> = { dismiss(): void; close(res: R | null | undefined): void; resize(size: LuDialogSize): void };
