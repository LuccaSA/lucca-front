import { ChangeDetectionStrategy, Component, ErrorHandler, inject, Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Route, Router, RouterFeatures, RouterOutlet } from '@angular/router';
import { injectDialogData, injectDialogRef, LuDialogRef } from '../model';

import { By } from '@angular/platform-browser';
import { EMPTY, Observable, of, Subject, throwError } from 'rxjs';
import { MockInstance, vi } from 'vitest';
import { LuDialogService } from '../dialog.service';
import { DIALOG_ROUTE_CLOSE_TRIGGER, DIALOG_ROUTE_DISMISS_TRIGGER, DialogRouteCloseTrigger, DialogRouteDialogConfig, DialogRouteDismissTrigger } from './dialog-routing.models';
import { dialogLazyRouteFactory, DialogFactoryResultOptions, dialogRouteFactory } from './dialog-routing.utils';

const originalOpen = LuDialogService.prototype.open;

let _dialogRef: LuDialogRef<unknown, unknown>;
let _openDialogs = 0;

const $dialogOpen = () => vi.mocked(LuDialogService.prototype.open);
const $dialogRef = () => _dialogRef;
const $openDialogs = () => _openDialogs;
const reset$openDialogs = () => {
	_openDialogs = 0;
};

/**
 * Spies on every `LuDialogService` instance through its prototype rather than mocking
 * `provideLuDialog`. `dialog-routing.component.ts` calls `provideLuDialog()` while its
 * decorator is evaluated, so the resulting provider is baked in the first time that module
 * is loaded. Specs share a module registry (`isolate: false`), which means a module mock
 * would only apply when this file happens to be the first of its worker to pull the dialog
 * entrypoint in.
 */
function spyOnDialogOpen(): void {
	vi.spyOn(LuDialogService.prototype, 'open').mockImplementation(function (this: LuDialogService, config) {
		_openDialogs++;
		const ref = originalOpen.call(this, config);
		_dialogRef = ref as LuDialogRef<unknown, unknown>;
		vi.spyOn(ref, 'close');
		vi.spyOn(ref, 'dismiss');
		vi.spyOn(ref, 'dismissWithoutAnimation');
		return ref;
	});
}

interface DialogRoutingTestDialogData {
	foo: string;
}

@Component({
	selector: 'lu-dialog-routing-test',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DialogRoutingTestComponent {
	dialogData = injectDialogData<DialogRoutingTestDialogData>();
}

@Component({
	selector: 'lu-harvest-routed-dialog-test',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HarvestRoutedDialogComponent {
	readonly ref = injectDialogRef<string>();
}

@Injectable()
class ProvidedInParentComponentService {
	value = 'provided-in-parent';
}

@Injectable()
class ProvidedInParentRouteService {
	value = 'provided-in-parent-route';
}

@Component({
	selector: 'lu-parent',
	imports: [RouterOutlet],
	providers: [ProvidedInParentComponentService],
	template: '<router-outlet />',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class ParentComponent {}

@Component({
	selector: 'lu-dialog-routing-test',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DialogRoutingTestWithParentDIComponent {
	parentService = inject(ProvidedInParentComponentService);
	routeService = inject(ProvidedInParentRouteService);
}

@Component({
	selector: 'lu-dialog-routing-with-router-outlet-test',
	imports: [RouterOutlet],
	template: '<router-outlet />',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DialogRoutingWithRouterOutletTestComponent {}

@Component({
	selector: 'lu-app-test',
	imports: [RouterOutlet],
	template: '<router-outlet />',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class AppTestComponent {}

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

describe('dialog-routing.utils', () => {
	describe('dialogRouteFactory', () => {
		const guard1 = vi.fn(() => true);
		const guard2 = vi.fn(() => true);

		beforeEach(() => {
			vi.useFakeTimers();
			guard1.mockReset();
			guard2.mockReset();
			reset$openDialogs();
			spyOnDialogOpen();
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		const addTestRoute = dialogRouteFactory(DialogRoutingTestComponent, {
			dialogRouteConfig: {
				canActivate: [guard1],
			},
		});

		it('should work with synchronous data', async () => {
			// Arrange
			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
			});

			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test/bar');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Assert
			expect($dialogOpen()).toHaveBeenCalledTimes(1);
			expect($dialogOpen()).toHaveBeenCalledWith(
				expect.objectContaining({
					data: { foo: 'bar' },
				}),
			);
		});

		it('should work with Promise data', async () => {
			// Arrange
			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => Promise.resolve({ foo: 'baz' }),
			});

			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test/baz');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Assert
			expect($dialogOpen()).toHaveBeenCalledTimes(1);
			expect($dialogOpen()).toHaveBeenCalledWith(
				expect.objectContaining({
					data: { foo: 'baz' },
				}),
			);
		});

		it('should work with observable data', async () => {
			// Arrange
			const data$ = new Subject<{ foo: string }>();

			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => data$,
			});

			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test/bar');
			fixture.detectChanges();
			data$.next({ foo: 'bar' });
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Assert
			expect($dialogOpen()).toHaveBeenCalledTimes(1);
			expect($dialogOpen()).toHaveBeenCalledWith(
				expect.objectContaining({
					data: { foo: 'bar' },
				}),
			);
		});

		it('should work with a guard added on both factoryConfig and factoryCall', async () => {
			// Arrange
			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					canActivate: [guard2],
				},
			});

			const { router } = initTest(route);

			// Act
			await router.navigateByUrl('/test/bar');

			// Assert
			expect(guard1).toHaveBeenCalledTimes(1);
			expect(guard2).toHaveBeenCalledTimes(1);
		});

		it('should call canDeactivate guards when a navigation occurs', async () => {
			// Arrange
			const canDeactivateGuard1 = vi.fn(() => true);
			const canDeactivateGuard2 = vi.fn(() => true);

			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					canDeactivate: [canDeactivateGuard1, canDeactivateGuard2],
				},
			});
			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test/bar');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Navigate away to trigger canDeactivate
			await router.navigateByUrl('/');

			// Assert
			expect(canDeactivateGuard1).toHaveBeenCalledTimes(1);
			expect(canDeactivateGuard2).toHaveBeenCalledTimes(1);
			expect($dialogRef().dismissWithoutAnimation).toHaveBeenCalledTimes(1);
		});

		it('should call canDeactivate once when dialog is dismissed', async () => {
			// Arrange
			const canDeactivateGuard = vi.fn(() => true);

			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					canDeactivate: [canDeactivateGuard],
				},
			});
			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test/bar');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Navigate away to trigger canDeactivate - use real timers to avoid infinite timer loop from router navigation
			vi.useRealTimers();
			$dialogRef().dismiss();
			await fixture.whenStable();

			// Assert
			await vi.waitFor(() => {
				expect(canDeactivateGuard).toHaveBeenCalledTimes(1);
				expect($dialogRef().dismiss).toHaveBeenCalledTimes(1);
			});
		});

		it('should not call canDeactivate when dialog is closed', async () => {
			// Arrange
			const canDeactivateGuard = vi.fn(() => true);

			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					canDeactivate: [canDeactivateGuard],
				},
			});
			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test/bar');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Navigate away to trigger canDeactivate - use real timers to avoid infinite timer loop from router navigation
			vi.useRealTimers();
			$dialogRef().close();
			await fixture.whenStable();

			// Assert
			await vi.waitFor(() => {
				expect(canDeactivateGuard).toHaveBeenCalledTimes(0);
				expect($dialogRef().close).toHaveBeenCalledTimes(1);
			});
		});

		it('should keep dialog opened when canDeactivate return false', async () => {
			// Arrange
			const canDeactivateGuard = vi.fn(() => false);

			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					canDeactivate: [canDeactivateGuard],
				},
			});
			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test/bar');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Navigate away to trigger canDeactivate
			await router.navigateByUrl('/');

			// Assert
			expect(canDeactivateGuard).toHaveBeenCalledTimes(1);
			expect($dialogRef().dismissWithoutAnimation).not.toHaveBeenCalled();
		});

		it('should cancel the navigation when canDeactivate completes without a value', async () => {
			// Arrange
			const emptyGuard = vi.fn(() => EMPTY);

			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					canDeactivate: [emptyGuard],
				},
			});
			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test/bar');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Navigate away to trigger canDeactivate
			const navigated = router.navigateByUrl('/');

			// Assert
			await expect(navigated).resolves.toBe(false);
			expect(emptyGuard).toHaveBeenCalledTimes(1);
			expect($dialogRef().dismissWithoutAnimation).not.toHaveBeenCalled();
		});

		async function openDialogWithDialogConfig(dialogConfig: DialogRouteDialogConfig<DialogRoutingTestComponent>, ...canDeactivate: (() => boolean)[]) {
			const addRouteWithDialogConfig = dialogRouteFactory(DialogRoutingTestComponent, { dialogConfig });
			const route = addRouteWithDialogConfig({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: canDeactivate.length ? { canDeactivate } : undefined,
			});
			const { router, fixture } = initTest(route);

			await router.navigateByUrl('/test/bar');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Use real timers to avoid infinite timer loop from router navigation
			vi.useRealTimers();

			const dismissed = vi.fn();
			$dialogRef().dismissed$.subscribe(dismissed);
			return { router, fixture, dismissed };
		}

		describe('with a canClose in its dialog config', () => {
			const openDialogWithCanClose = (canClose: (dialog: DialogRoutingTestComponent) => boolean | Observable<boolean>, ...canDeactivate: (() => boolean)[]) =>
				openDialogWithDialogConfig({ canClose }, ...canDeactivate);

			it.each<{ answer: string; canClose: () => boolean | Observable<boolean> }>([
				{ answer: 'false', canClose: () => false },
				{ answer: 'of(false)', canClose: () => of(false) },
				{ answer: 'EMPTY', canClose: () => EMPTY },
			])('should keep the dialog open when canClose answers $answer', async ({ canClose }) => {
				// Arrange
				const canCloseSpy = vi.fn(canClose);
				const { router, fixture, dismissed } = await openDialogWithCanClose(canCloseSpy);

				// Act
				$dialogRef().dismiss();
				await fixture.whenStable();

				// Assert
				expect(canCloseSpy).toHaveBeenCalledOnce();
				expect(dismissed).not.toHaveBeenCalled();
				expect(router.url).toBe('/test/bar');
			});

			it('should give canClose the component of the route, and dismiss when it allows it', async () => {
				// Arrange
				const canClose = vi.fn((dialog: DialogRoutingTestComponent) => dialog.dialogData.foo === 'bar');
				const { router, dismissed } = await openDialogWithCanClose(canClose);

				// Act
				$dialogRef().dismiss();

				// Assert
				await vi.waitFor(() => expect(router.url).toBe('/'));
				expect(dismissed).toHaveBeenCalledOnce();
				expect(canClose.mock.calls[0][0]).toBeInstanceOf(DialogRoutingTestComponent);
			});

			it('should not run canDeactivate guards once canClose refuses', async () => {
				// Arrange
				const canDeactivateGuard = vi.fn(() => true);
				const { router, fixture, dismissed } = await openDialogWithCanClose(() => false, canDeactivateGuard);

				// Act
				$dialogRef().dismiss();
				await fixture.whenStable();

				// Assert
				expect(canDeactivateGuard).not.toHaveBeenCalled();
				expect(dismissed).not.toHaveBeenCalled();
				expect(router.url).toBe('/test/bar');
			});

			it('should still run canDeactivate guards when canClose allows it', async () => {
				// Arrange
				const canDeactivateGuard = vi.fn(() => false);
				const { router, fixture, dismissed } = await openDialogWithCanClose(() => true, canDeactivateGuard);

				// Act
				$dialogRef().dismiss();
				await fixture.whenStable();

				// Assert
				expect(canDeactivateGuard).toHaveBeenCalledOnce();
				expect(dismissed).not.toHaveBeenCalled();
				expect(router.url).toBe('/test/bar');
			});

			it('should leave a navigation to canDeactivate, without asking canClose', async () => {
				// Arrange
				const canClose = vi.fn(() => false);
				const { router } = await openDialogWithCanClose(canClose);

				// Act
				await router.navigateByUrl('/');

				// Assert
				expect(router.url).toBe('/');
				expect(canClose).not.toHaveBeenCalled();
			});

			describe('when a guard fails', () => {
				const guardError = new Error('guard failed');
				let handleError: MockInstance<ErrorHandler['handleError']>;

				beforeEach(() => {
					handleError = vi.spyOn(ErrorHandler.prototype, 'handleError').mockImplementation(() => undefined);
				});

				afterEach(() => {
					handleError.mockRestore();
				});

				it.each<{ failure: string; canClose: () => boolean | Observable<boolean> }>([
					{
						failure: 'throws',
						canClose: () => {
							throw guardError;
						},
					},
					{ failure: 'errors', canClose: () => throwError(() => guardError) },
				])('should keep the dialog open and report the error when canClose $failure', async ({ canClose }) => {
					// Arrange
					const { router, fixture, dismissed } = await openDialogWithCanClose(canClose);

					// Act
					$dialogRef().dismiss();
					await fixture.whenStable();

					// Assert
					expect(dismissed).not.toHaveBeenCalled();
					expect(router.url).toBe('/test/bar');
					expect(handleError).toHaveBeenCalledExactlyOnceWith(guardError);
				});

				it('should keep the dialog open and report the error when a canDeactivate guard throws', async () => {
					// Arrange
					const failingGuard = vi.fn((): boolean => {
						throw guardError;
					});
					const { router, fixture, dismissed } = await openDialogWithCanClose(() => true, failingGuard);

					// Act
					$dialogRef().dismiss();
					await fixture.whenStable();

					// Assert
					expect(failingGuard).toHaveBeenCalledOnce();
					expect(dismissed).not.toHaveBeenCalled();
					expect(router.url).toBe('/test/bar');
					expect(handleError).toHaveBeenCalledExactlyOnceWith(guardError);
				});

				it('should still listen to the escape key after canClose failed', async () => {
					// Arrange
					const canClose = vi
						.fn<() => boolean>()
						.mockImplementationOnce(() => {
							throw guardError;
						})
						.mockReturnValue(true);
					const { router, fixture, dismissed } = await openDialogWithCanClose(canClose);
					const pressEscape = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

					// Act
					pressEscape();
					await fixture.whenStable();
					pressEscape();

					// Assert
					await vi.waitFor(() => expect(router.url).toBe('/'));
					expect(canClose).toHaveBeenCalledTimes(2);
					expect(dismissed).toHaveBeenCalledOnce();
				});
			});
		});

		describe('with a canDismiss in its dialog config', () => {
			it.each<{ answer: string; canDismiss: () => boolean | Observable<boolean> }>([
				{ answer: 'false', canDismiss: () => false },
				{ answer: 'of(false)', canDismiss: () => of(false) },
			])('should keep the dialog open when canDismiss answers $answer', async ({ canDismiss }) => {
				// Arrange
				const canDismissSpy = vi.fn(canDismiss);
				const { router, fixture, dismissed } = await openDialogWithDialogConfig({ canDismiss: canDismissSpy });

				// Act
				$dialogRef().dismiss();
				await fixture.whenStable();

				// Assert
				expect(canDismissSpy).toHaveBeenCalledOnce();
				expect(dismissed).not.toHaveBeenCalled();
				expect(router.url).toBe('/test/bar');
			});

			it('should dismiss the dialog when canDismiss allows it', async () => {
				// Arrange
				const canDismiss = vi.fn(() => true);
				const { router, dismissed } = await openDialogWithDialogConfig({ canDismiss });

				// Act
				$dialogRef().dismiss();

				// Assert
				await vi.waitFor(() => expect(router.url).toBe('/'));
				expect(canDismiss).toHaveBeenCalledOnce();
				expect(dismissed).toHaveBeenCalledOnce();
			});

			it('should run canDismiss after canClose, and the canDeactivate guards after canDismiss', async () => {
				// Arrange
				const calls: string[] = [];
				const allow = (name: string) => () => {
					calls.push(name);
					return true;
				};
				const { router, dismissed } = await openDialogWithDialogConfig({ canClose: allow('canClose'), canDismiss: allow('canDismiss') }, allow('canDeactivate'));

				// Act
				$dialogRef().dismiss();

				// Assert
				await vi.waitFor(() => expect(router.url).toBe('/'));
				expect(calls).toEqual(['canClose', 'canDismiss', 'canDeactivate']);
				expect(dismissed).toHaveBeenCalledOnce();
			});
		});

		describe.each([
			{ trigger: 'header close button', dismissDialog: () => $dialogRef().dismiss() },
			{ trigger: 'escape key', dismissDialog: () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) },
			{ trigger: 'backdrop click', dismissDialog: () => document.querySelector<HTMLElement>('.dialog_backdrop')!.click() },
		])('when dismissed with the $trigger', ({ dismissDialog }) => {
			async function openGuardedDialog(...canDeactivate: (() => boolean | Observable<boolean>)[]) {
				const route = addTestRoute({
					path: 'test/:name',
					dataFactory: () => ({ foo: 'bar' }),
					dialogRouteConfig: {
						canDeactivate,
					},
				});
				const { router, fixture } = initTest(route);

				await router.navigateByUrl('/test/bar');
				fixture.detectChanges();
				await fixture.whenStable();
				await vi.runAllTimersAsync();

				// Use real timers to avoid infinite timer loop from router navigation
				vi.useRealTimers();

				return { router, fixture };
			}

			it('should keep dialog opened when canDeactivate return false', async () => {
				// Arrange
				const canDeactivateGuard = vi.fn(() => false);
				const { router, fixture } = await openGuardedDialog(canDeactivateGuard);
				const dismissed = vi.fn();
				$dialogRef().dismissed$.subscribe(dismissed);

				// Act
				dismissDialog();
				await fixture.whenStable();

				// Assert
				expect(canDeactivateGuard).toHaveBeenCalledTimes(1);
				expect(dismissed).not.toHaveBeenCalled();
				expect(router.url).toBe('/test/bar');
			});

			it('should dismiss dialog when canDeactivate return true', async () => {
				// Arrange
				const canDeactivateGuard = vi.fn(() => true);
				const { router, fixture } = await openGuardedDialog(canDeactivateGuard);
				const dismissed = vi.fn();
				$dialogRef().dismissed$.subscribe(dismissed);

				// Act
				dismissDialog();
				await fixture.whenStable();

				// Assert
				await vi.waitFor(() => {
					expect(canDeactivateGuard).toHaveBeenCalledTimes(1);
					expect(dismissed).toHaveBeenCalledTimes(1);
					expect(router.url).toBe('/');
				});
			});

			it('should keep dialog opened when a later canDeactivate return false', async () => {
				// Arrange
				const allowingGuard = vi.fn(() => true);
				const vetoingGuard = vi.fn(() => false);
				const { router, fixture } = await openGuardedDialog(allowingGuard, vetoingGuard);
				const dismissed = vi.fn();
				$dialogRef().dismissed$.subscribe(dismissed);

				// Act
				dismissDialog();
				await fixture.whenStable();

				// Assert
				expect(allowingGuard).toHaveBeenCalledTimes(1);
				expect(vetoingGuard).toHaveBeenCalledTimes(1);
				expect(dismissed).not.toHaveBeenCalled();
				expect(router.url).toBe('/test/bar');
			});

			it('should not call later canDeactivate guards once one return false', async () => {
				// Arrange
				const vetoingGuard = vi.fn(() => false);
				const allowingGuard = vi.fn(() => true);
				const { router, fixture } = await openGuardedDialog(vetoingGuard, allowingGuard);
				const dismissed = vi.fn();
				$dialogRef().dismissed$.subscribe(dismissed);

				// Act
				dismissDialog();
				await fixture.whenStable();

				// Assert
				expect(vetoingGuard).toHaveBeenCalledTimes(1);
				expect(allowingGuard).not.toHaveBeenCalled();
				expect(dismissed).not.toHaveBeenCalled();
				expect(router.url).toBe('/test/bar');
			});

			it('should keep dialog opened when canDeactivate completes without a value', async () => {
				// Arrange
				const emptyGuard = vi.fn(() => EMPTY);
				const { router, fixture } = await openGuardedDialog(emptyGuard);
				const dismissed = vi.fn();
				$dialogRef().dismissed$.subscribe(dismissed);

				// Act
				dismissDialog();
				await fixture.whenStable();

				// Assert
				expect(emptyGuard).toHaveBeenCalledTimes(1);
				expect(dismissed).not.toHaveBeenCalled();
				expect(router.url).toBe('/test/bar');
			});

			it('should keep dialog opened when one canDeactivate completes without a value and another return true', async () => {
				// Arrange
				const emptyGuard = vi.fn(() => EMPTY);
				const allowingGuard = vi.fn(() => true);
				const { router, fixture } = await openGuardedDialog(emptyGuard, allowingGuard);
				const dismissed = vi.fn();
				$dialogRef().dismissed$.subscribe(dismissed);

				// Act
				dismissDialog();
				await fixture.whenStable();

				// Assert
				expect(dismissed).not.toHaveBeenCalled();
				expect(router.url).toBe('/test/bar');
			});

			it('should dismiss dialog when every canDeactivate return true', async () => {
				// Arrange
				const firstGuard = vi.fn(() => true);
				const secondGuard = vi.fn(() => true);
				const { router, fixture } = await openGuardedDialog(firstGuard, secondGuard);
				const dismissed = vi.fn();
				$dialogRef().dismissed$.subscribe(dismissed);

				// Act
				dismissDialog();
				await fixture.whenStable();

				// Assert
				await vi.waitFor(() => {
					expect(firstGuard).toHaveBeenCalledTimes(1);
					expect(secondGuard).toHaveBeenCalledTimes(1);
					expect(dismissed).toHaveBeenCalledTimes(1);
					expect(router.url).toBe('/');
				});
			});
		});

		describe('once the dialog is closed', () => {
			const addHarvestRoute = dialogRouteFactory(HarvestRoutedDialogComponent);

			async function openHarvestDialog(url: string, dialogRouteConfig: DialogFactoryResultOptions<HarvestRoutedDialogComponent>['dialogRouteConfig'] = {}) {
				const { router, fixture } = initTest(addHarvestRoute({ path: 'harvests/:id', dialogRouteConfig }));

				await router.navigateByUrl(url);
				fixture.detectChanges();
				await fixture.whenStable();
				await vi.runAllTimersAsync();

				// Use real timers to avoid infinite timer loop from router navigation
				vi.useRealTimers();

				const dialog = fixture.debugElement.parent?.query(By.directive(HarvestRoutedDialogComponent)).componentInstance as HarvestRoutedDialogComponent;
				return { router, fixture, dialog };
			}

			it('should go back to the parent route, keeping the query params', async () => {
				// Arrange
				const { router, dialog } = await openHarvestDialog('/harvests/12?season=spring');

				// Act
				dialog.ref.close('Carrot');

				// Assert
				await vi.waitFor(() => expect(router.url).toBe('/?season=spring'));
			});

			it('should give onClosed the result, instead of going back', async () => {
				// Arrange
				let trigger: DialogRouteCloseTrigger | null = null;
				const onClosed = vi.fn(() => {
					trigger = inject(DIALOG_ROUTE_CLOSE_TRIGGER);
				});
				const { router, fixture, dialog } = await openHarvestDialog('/harvests/12', { onClosed });

				// Act
				dialog.ref.close('Carrot');
				await fixture.whenStable();

				// Assert
				expect(onClosed).toHaveBeenCalledExactlyOnceWith('Carrot');
				expect(trigger).toBe('dialog:closed');
				expect(router.url).toBe('/harvests/12');
			});

			it('should call onDismissed, instead of going back', async () => {
				// Arrange
				let trigger: DialogRouteDismissTrigger | null = null;
				const onDismissed = vi.fn(() => {
					trigger = inject(DIALOG_ROUTE_DISMISS_TRIGGER);
				});
				const { router, fixture, dialog } = await openHarvestDialog('/harvests/12', { onDismissed });

				// Act
				dialog.ref.dismiss();
				await fixture.whenStable();

				// Assert
				expect(onDismissed).toHaveBeenCalledOnce();
				expect(trigger).toBe('dialog:dismissed');
				expect(router.url).toBe('/harvests/12');
			});

			it('should tell onDismissed that a navigation closed the dialog', async () => {
				// Arrange
				let trigger: DialogRouteDismissTrigger | null = null;
				const onDismissed = vi.fn(() => {
					trigger = inject(DIALOG_ROUTE_DISMISS_TRIGGER);
				});
				const { router } = await openHarvestDialog('/harvests/12', { onDismissed });

				// Act
				await router.navigateByUrl('/');

				// Assert
				await vi.waitFor(() => expect(onDismissed).toHaveBeenCalledOnce());
				expect(trigger).toBe('navigation');
				expect(router.url).toBe('/');
			});

			it('should tell onDismissed that a navigation closed the dialog, without waiting for a closing animation', async () => {
				// Arrange
				const animations = mockClosingAnimations();
				const onDismissed = vi.fn();
				const { router } = await openHarvestDialog('/harvests/12', { onDismissed });

				try {
					// Act
					await router.navigateByUrl('/');

					// Assert
					await vi.waitFor(() => expect(onDismissed).toHaveBeenCalledOnce());
				} finally {
					animations.restore();
				}
			});
		});

		it('should support children', async () => {
			// Arrange
			const addTestRouteWithChildren = dialogRouteFactory(DialogRoutingWithRouterOutletTestComponent, {
				dialogRouteConfig: {
					children: [
						{
							path: 'child1',
							component: Child1Component,
						},
						{
							path: 'child2',
							component: Child2Component,
						},
						{
							path: '',
							pathMatch: 'full',
							redirectTo: 'child1',
						},
					],
				},
			});
			const route = addTestRouteWithChildren({
				path: 'test',
			});

			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Assert
			expect(router.url).toBe('/test/child1');
			expect(fixture.debugElement.parent?.query(By.directive(Child1Component))).toBeTruthy();
			expect(fixture.debugElement.parent?.query(By.directive(Child2Component))).toBeFalsy();
			expect($dialogOpen()).toHaveBeenCalledTimes(1);

			// Act 2
			await router.navigateByUrl('/test/child2');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Assert 2
			expect(router.url).toBe('/test/child2');
			expect(fixture.debugElement.parent?.query(By.directive(Child1Component))).toBeFalsy();
			expect(fixture.debugElement.parent?.query(By.directive(Child2Component))).toBeTruthy();
			expect($dialogOpen()).toHaveBeenCalledTimes(1); // Still 1, dialog not reopened
			expect($dialogRef().close).not.toHaveBeenCalled();
			expect($dialogRef().dismiss).not.toHaveBeenCalled();
		});

		it('should be able to inject parent service', async () => {
			// Arrange
			const addTestRouteWithParentDI = dialogRouteFactory(DialogRoutingTestWithParentDIComponent, {});

			const { router, fixture } = initTest({
				path: 'parent',
				component: ParentComponent,
				providers: [ProvidedInParentRouteService],
				children: [
					addTestRouteWithParentDI({
						path: 'test',
					}),
				],
			});

			// Act
			await router.navigateByUrl('/parent/test');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			const dialogComponent = fixture.debugElement.parent?.query(By.directive(DialogRoutingTestWithParentDIComponent)).componentInstance as DialogRoutingTestWithParentDIComponent;

			// Assert
			expect($dialogOpen()).toHaveBeenCalledTimes(1);
			expect(dialogComponent).toBeTruthy();
			expect(dialogComponent.parentService.value).toBe('provided-in-parent');
			expect(dialogComponent.routeService.value).toBe('provided-in-parent-route');
		});

		it('should handle nested dialogs', async () => {
			// Arrange
			const createParentDialogRoute = dialogRouteFactory(ParentComponent);
			const createNestedDialogRoute = dialogRouteFactory(DialogRoutingTestWithParentDIComponent);

			const { router, fixture } = initTest(
				createParentDialogRoute({
					path: 'dialog-parent',
					dialogRouteConfig: {
						providers: [ProvidedInParentRouteService],
						children: [createNestedDialogRoute({ path: 'dialog-nested' })],
					},
				}),
			);

			// Act
			await router.navigateByUrl('/dialog-parent/dialog-nested');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			const parentDialog = fixture.debugElement.parent?.query(By.directive(ParentComponent));
			const nestedDialog = fixture.debugElement.parent?.query(By.directive(DialogRoutingTestWithParentDIComponent));

			// Assert
			expect($openDialogs()).toBe(2);
			expect(parentDialog).toBeTruthy();
			expect(nestedDialog).toBeTruthy();
		});

		it('should read params from ActivatedRoute injection', async () => {
			// Arrange
			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: '' + inject(ActivatedRoute).snapshot.params['name'] }),
			});

			const { router, fixture } = initTest(route);

			// Act
			await router.navigateByUrl('/test/BAZ');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Assert
			expect($dialogOpen()).toHaveBeenCalledTimes(1);
			expect($dialogOpen()).toHaveBeenCalledWith(
				expect.objectContaining({
					data: { foo: 'BAZ' },
				}),
			);
		});

		it('should open one dialog when navigating away from another dialog', async () => {
			// Arrange
			const dialogRoute1 = addTestRoute({
				path: 'test/bar',
				dataFactory: () => ({ foo: 'bar' }),
			});

			const dialogRoute2 = addTestRoute({
				path: 'test/baz',
				dataFactory: () => ({ foo: 'baz' }),
			});

			const { router, fixture } = initTest([dialogRoute1, dialogRoute2]);

			// Act
			await router.navigateByUrl('/test/bar');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();
			expect($openDialogs()).toBe(1);

			await router.navigateByUrl('/test/baz');
			fixture.detectChanges();
			await fixture.whenStable();
			await vi.runAllTimersAsync();

			// Assert
			expect(router.url).toBe('/test/baz');
			expect($openDialogs()).toBe(2);
		});

		it('should retain outlet configuration when passed in dialogRouteConfig at factory creation', () => {
			// Arrange
			const addTestRouteWithOutlet = dialogRouteFactory(DialogRoutingTestComponent, {
				dialogRouteConfig: {
					outlet: 'myOutlet',
				},
			});

			const route = addTestRouteWithOutlet({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
			});

			// Assert
			expect(route.outlet).toBe('myOutlet');
		});

		it('should retain outlet configuration when passed in dialogRouteConfig at factory call', () => {
			// Arrange
			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					outlet: 'callOutlet',
				},
			});

			// Assert
			expect(route.outlet).toBe('callOutlet');
		});

		it('should prioritize outlet configuration from factory call over factory creation', () => {
			// Arrange
			const addTestRouteWithOutlet = dialogRouteFactory(DialogRoutingTestComponent, {
				dialogRouteConfig: {
					outlet: 'factoryOutlet',
				},
			});

			const route = addTestRouteWithOutlet({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					outlet: 'callOutlet',
				},
			});

			// Assert
			expect(route.outlet).toBe('callOutlet');
		});

		function initTest(route: Route | Route[], features: RouterFeatures[] = []) {
			TestBed.configureTestingModule({
				imports: [AppTestComponent],
				providers: [provideRouter([...(Array.isArray(route) ? route : [route]), { path: '', pathMatch: 'full', component: EmptyComponent }], ...features)],
			});

			return {
				router: TestBed.inject(Router),
				fixture: TestBed.createComponent(AppTestComponent),
			};
		}
	});

	describe('dialogLazyRouteFactory', () => {
		it('should retain outlet configuration when passed in dialogRouteConfig at factory creation', () => {
			// Arrange
			const addTestRouteWithOutlet = dialogLazyRouteFactory(() => Promise.resolve(DialogRoutingTestComponent), {
				dialogRouteConfig: {
					outlet: 'myLazyOutlet',
				},
			});

			const route = addTestRouteWithOutlet({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
			});

			// Assert
			expect(route.outlet).toBe('myLazyOutlet');
		});

		it('should retain outlet configuration when passed in dialogRouteConfig at factory call', () => {
			// Arrange
			const addTestRoute = dialogLazyRouteFactory(() => Promise.resolve(DialogRoutingTestComponent));

			const route = addTestRoute({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					outlet: 'callLazyOutlet',
				},
			});

			// Assert
			expect(route.outlet).toBe('callLazyOutlet');
		});

		it('should prioritize outlet configuration from factory call over factory creation', () => {
			// Arrange
			const addTestRouteWithOutlet = dialogLazyRouteFactory(() => Promise.resolve(DialogRoutingTestComponent), {
				dialogRouteConfig: {
					outlet: 'factoryLazyOutlet',
				},
			});

			const route = addTestRouteWithOutlet({
				path: 'test/:name',
				dataFactory: () => ({ foo: 'bar' }),
				dialogRouteConfig: {
					outlet: 'callLazyOutlet',
				},
			});

			// Assert
			expect(route.outlet).toBe('callLazyOutlet');
		});
	});
});

@Component({
	selector: 'lu-dialog-routing-empty',
	template: ``,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class EmptyComponent {}

@Component({
	selector: 'lu-dialog-routing-child1',
	template: `Child1`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class Child1Component {}

@Component({
	selector: 'lu-dialog-routing-child2',
	template: `Child2`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class Child2Component {}
