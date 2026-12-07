import { assertInInjectionContext, ChangeDetectionStrategy, Component, DestroyRef, inject, Injector, OnDestroy, OnInit, runInInjectionContext, signal, TemplateRef, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, CanDeactivateFn, DeprecatedGuard, GuardResult, Router, RouterOutlet } from '@angular/router';
import { catchError, concat, defaultIfEmpty, defer, every, map, Observable, of, take } from 'rxjs';
import { provideLuDialog } from '../dialog.providers';
import { LuDialogService } from '../dialog.service';
import { LuDialogData, LuDialogRef, LuDialogResult } from '../model';
import {
	DIALOG_ROUTE_CLOSE_TRIGGER,
	DIALOG_ROUTE_CONFIG,
	DIALOG_ROUTE_DISMISS_TRIGGER,
	DialogRouteCloseTrigger,
	DialogRouteData,
	DialogRouteDialogConfig,
	DialogRouteDismissTrigger,
} from './dialog-routing.models';
import { noRouteReuseFlag } from './dialog-routing.reuse-strategy';
import { deferrableToObservable, deferrableToPromise, DialogResolveFn, toCanDeactivateFn } from './dialog-routing.utils';

/**
 * Default onClosed/onDismissed function that navigates back to the parent route when the dialog is closed or dismissed.
 */
export function defaultOnClosedFn(): void;
/**
 * Default onClosed/onDismissed function that navigates back to the parent route when the dialog is closed or dismissed.
 * @deprecated Use non-generic version instead.
 */
export function defaultOnClosedFn<_C>(): void;
export function defaultOnClosedFn<C>(): void {
	let trigger: DialogRouteCloseTrigger | DialogRouteDismissTrigger | null = null;

	try {
		assertInInjectionContext(defaultOnClosedFn);
		trigger = inject(DIALOG_ROUTE_CLOSE_TRIGGER, { optional: true }) ?? inject(DIALOG_ROUTE_DISMISS_TRIGGER, { optional: true });
	} catch {
		// Not in injection context, do nothing
	}

	if (trigger === 'navigation') {
		// If the dialog is closed because of a navigation, we don't need to do anything.
		// It would cancel the navigation that is already in progress.
		return;
	}

	const router = inject(Router);
	const route = inject(ActivatedRoute);
	const routeData = route.snapshot.data as DialogRouteData<C>;
	const next = routeData.dialogRouteConfig.path
		? routeData.dialogRouteConfig.path
				.split('/')
				.map(() => '..')
				.join('/')
		: '';

	return void router.navigate([next], {
		relativeTo: route.children[0],
		queryParamsHandling: 'preserve',
	});
}

@Component({
	selector: 'lu-dialog-routing-container',
	imports: [RouterOutlet],
	template: `
		<ng-template>
			<router-outlet (activate)="dialogComponentInstance.set($event)" (deactivate)="dialogComponentInstance.set(null)" />
		</ng-template>
	`,
	styles: [
		`
			:host {
				display: none;
			}
		`,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		provideLuDialog(),
		{
			provide: DIALOG_ROUTE_CONFIG,
			useFactory: () => inject(DialogRoutingContainerComponent).config,
		},
	],
})
export class DialogRoutingContainerComponent<C> implements OnDestroy, OnInit {
	readonly #route = inject(ActivatedRoute);
	readonly #router = inject(Router);
	readonly #destroyRef = inject(DestroyRef);
	readonly #dialog = inject(LuDialogService);
	readonly injector = inject(Injector);
	readonly config = this.#routeData.dialogRouteConfig;
	protected readonly dialogComponentInstance = signal<C | null>(null);
	protected readonly dialogTemplate = viewChild.required(TemplateRef);
	#closeTrigger?: DialogRouteCloseTrigger | DialogRouteDismissTrigger;

	#ref?: LuDialogRef<C>;

	static [noRouteReuseFlag] = true;

	get #routeData(): DialogRouteData<C> {
		return this.#route.snapshot.data as DialogRouteData<C>;
	}

	ngOnInit(): void {
		void this.#openDialog();
	}

	/**
	 * In this context, ngOnDestroy is called when the user navigates away from the route.
	 * The navigation can be triggered:
	 * - from within the dialog (#ref.dismissed => config.onClosed/defaultOnClosedFn/config.onDismissed/defaultOnClosedFn => ngOnDestroy)
	 * - from router navigation (ngOnDestroy => #ref.dismissed => config.onDismissed/defaultOnClosedFn)
	 */
	ngOnDestroy(): void {
		this.#closeTrigger ??= 'navigation';
		this.#ref?.dismiss();
	}

	async #openDialog(): Promise<void> {
		const [data, dialogConfig] = await Promise.all([
			this.config.dataFactory ? this.#resolve(this.config.dataFactory) : (Promise.resolve() as Awaited<LuDialogData<C>>),
			this.#resolve(this.config.dialogConfigFactory),
		]);

		this.#ref = this.#dialog.open<C>({
			...dialogConfig,
			// A routed dialog closes through its route, not through the cdk's closeOnNavigation.
			cdkConfigOverride: { closeOnNavigation: false, ...dialogConfig.cdkConfigOverride },
			content: this.dialogTemplate(),
			data,
			// The dialog renders a template, so `LuDialogRef` has no component instance to give `canClose`: `canDismiss` runs it on the routed component.
			// It replaces the `canDismiss` of the config, which joins the same chain.
			canDismiss: this.#getCanDismissFn(dialogConfig),
		});

		this.#ref.result$.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((result) => this.#onDialogClosed(result));
		this.#ref.dismissed$.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(() => this.#onDialogDismissed());
	}

	#getCanDismissFn(dialogConfig: DialogRouteDialogConfig<C>): (() => Observable<boolean>) | undefined {
		const { canClose, canDismiss } = dialogConfig;
		const canDeactivate = this.config.canDeactivate ?? [];

		if (!canClose && !canDismiss && !canDeactivate.length) {
			return undefined;
		}

		return () => {
			// If already in a navigation-triggered destroy, allow dismiss without guards
			if (this.#closeTrigger) {
				return of(true);
			}

			// `canClose` runs first, then `canDismiss`, then the guards of the route.
			// Like the router, guards run one after the other and the first veto stops the chain.
			// Each guard counts once, and the whole chain resolves to a single boolean.
			// A guard that completes without a value is a veto: the router rejects it too (`EmptyError`).
			// A guard that fails, by throwing or with an error, is a veto too: the router cancels the navigation on it.
			const guards: (() => Observable<GuardResult>)[] = [
				...(canClose ? [() => this.#callCanClose(canClose)] : []),
				...(canDismiss ? [() => deferrableToObservable(canDismiss())] : []),
				...canDeactivate.map((cD) => () => this.callCanDeactivateFn(cD)),
			];
			const results$ = guards.map((guard) =>
				defer(guard).pipe(
					take(1),
					defaultIfEmpty(false),
					catchError((error: unknown) => {
						console.error(error);
						return of(false);
					}),
				),
			);

			return concat(...results$).pipe(
				map((guardResult) => (typeof guardResult === 'boolean' ? guardResult : true)),
				every((canDismiss) => canDismiss),
			);
		};
	}

	#callCanClose(canClose: (dialog: C) => boolean | Observable<boolean>): Observable<boolean> {
		const instance = this.dialogComponentInstance();

		// If instance is null, it means the dialog is already closed: there is nothing left to guard.
		return instance ? deferrableToObservable(canClose(instance)) : of(true);
	}

	callCanDeactivateFn(canDeactivateFn: CanDeactivateFn<C> | DeprecatedGuard): Observable<GuardResult> {
		const instance = this.dialogComponentInstance();

		if (!instance) {
			// If instance is null, it means the dialog is already closed. We allow deactivation in this case.
			return of(true);
		}

		const maybeAsyncResult = runInInjectionContext(this.injector, () => {
			const canDeactivate = toCanDeactivateFn(canDeactivateFn);
			return canDeactivate(instance, this.#route.snapshot, this.#router.routerState.snapshot, this.#router.routerState.snapshot);
		});
		return deferrableToObservable(maybeAsyncResult);
	}

	#onDialogDismissed(): void {
		this.#closeTrigger ??= 'dialog:dismissed';

		if (this.#closeTrigger === 'dialog:closed') {
			throw new Error('Dialog cannot be both closed and dismissed');
		}

		const injector = Injector.create({
			parent: this.injector,
			providers: [{ provide: DIALOG_ROUTE_DISMISS_TRIGGER, useValue: this.#closeTrigger }],
		});

		runInInjectionContext(injector, () => {
			if (this.config.onDismissed) {
				this.config.onDismissed();
			} else {
				defaultOnClosedFn();
			}
		});

		this.#ref = undefined;
	}

	#onDialogClosed(result: LuDialogResult<C>): void {
		this.#closeTrigger ??= 'dialog:closed';

		if (this.#closeTrigger === 'dialog:dismissed') {
			throw new Error('Dialog cannot be both closed and dismissed');
		}

		const injector = Injector.create({
			parent: this.injector,
			providers: [{ provide: DIALOG_ROUTE_CLOSE_TRIGGER, useValue: this.#closeTrigger }],
		});

		runInInjectionContext(injector, () => {
			if (this.config.onClosed) {
				this.config.onClosed(result);
			} else {
				defaultOnClosedFn();
			}
		});

		this.#ref = undefined;
	}

	async #resolve<T>(resolveFn: DialogResolveFn<T>): Promise<T> {
		const resolved = runInInjectionContext(this.injector, resolveFn);
		return deferrableToPromise(resolved);
	}
}
