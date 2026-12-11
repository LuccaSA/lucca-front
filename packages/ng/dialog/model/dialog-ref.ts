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
		this.detachSubscription = cdkRef.overlayRef
			.detachments()
			.pipe(takeUntil(this.closed$))
			.subscribe(() => {
				cdkRef.close(DISMISSED_VALUE);
			});
	}

	dismiss(): void {
		// If we can't dismiss this dialog box, just ignore the dismiss call.
		if (this.config.alert) {
			return;
		}

		this.canDismiss$()
			.pipe(take(1))
			.subscribe((close) => {
				if (close) {
					this.detachSubscription?.unsubscribe();
					this.cdkRef.close(DISMISSED_VALUE);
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
		this.detachSubscription?.unsubscribe();
		this.cdkRef.close(res);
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
