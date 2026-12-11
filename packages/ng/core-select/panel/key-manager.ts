import { ActiveDescendantKeyManager } from '@angular/cdk/a11y';
import { afterRenderEffect, computed, DestroyRef, EventEmitter, inject, Injectable, Injector, Signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { isNotNil } from '@lucca-front/ng/core';
import { asyncScheduler, filter, map, Observable, observeOn, take } from 'rxjs';
import { LuOptionComparer } from '../select.model';
import { CoreSelectPanelElement } from './selectable-item';

interface CoreSelectKeyManagerOptions<T> {
	queryList: Signal<readonly CoreSelectPanelElement<T>[]>;
	options: Signal<readonly T[]>;
	optionComparer: LuOptionComparer<T>;
	activeOptionIdChanged$: EventEmitter<string>;
	clueChange$: Observable<string>;
}

@Injectable()
export class CoreSelectKeyManager<T> {
	#destroyRef = inject(DestroyRef);
	#cdkKeyManager?: ActiveDescendantKeyManager<CoreSelectPanelElement<T>>;
	#hasSearchChanged = false;
	#options?: CoreSelectKeyManagerOptions<T>;
	#injector = inject(Injector);

	// eslint-disable-next-line @angular-eslint/prefer-signals
	#queryList: Signal<CoreSelectPanelElement<T>[]>;
	#queryList$: Observable<CoreSelectPanelElement<T>[]>;

	init(options: CoreSelectKeyManagerOptions<T>): void {
		this.#options = options;
		this.#queryList = computed(() => {
			return [...options.queryList()].sort((a, b) => {
				const comparison = a.elementRef.nativeElement.compareDocumentPosition(b.elementRef.nativeElement);
				if (comparison & Node.DOCUMENT_POSITION_FOLLOWING) {
					return -1;
				}
				if (comparison & Node.DOCUMENT_POSITION_PRECEDING) {
					return 1;
				}
				return 0;
			});
		});
		this.#queryList$ = toObservable(this.#queryList, { injector: this.#injector });
		this.#cdkKeyManager = new ActiveDescendantKeyManager(this.#queryList, this.#injector).withHomeAndEnd().skipPredicate((item) => item.disabled || item.isHidden());
		this.#bindClueChange(options.clueChange$);
		this.#bindOptionsChange(options);
		this.#bindActiveOptionIdChanged(options.activeOptionIdChanged$);
		this.#cdkKeyManager.setFirstItemActive();
	}

	onKeydown(event: KeyboardEvent): void {
		this.#cdkKeyManager?.onKeydown(event);
	}

	get activeItem(): CoreSelectPanelElement<T> | undefined {
		return this.#cdkKeyManager?.activeItem ?? undefined;
	}

	get activeItemIndex(): number {
		return this.#cdkKeyManager?.activeItemIndex ?? -1;
	}

	setActiveItem(index: number): void {
		this.#cdkKeyManager?.setActiveItem(index);
	}

	/**
	 * Moves the highlight onto a row the caller picked. Setting an item active by index is explicit
	 * activation, which the CDK lets through whatever the skip predicate says, so the rows that
	 * predicate rejects are refused here too: a hidden or disabled row must never become the active
	 * descendant the combobox points at, nor the row Enter acts on.
	 */
	setActiveItemByElement(item: CoreSelectPanelElement<T>): void {
		if (item.disabled || item.isHidden()) {
			return;
		}
		const index = this.#queryList().indexOf(item);
		if (index !== -1) {
			this.#cdkKeyManager?.setActiveItem(index);
		}
	}

	/** Highlights the row holding this option, leaving the current highlight alone if it is unreachable. */
	highlightOption(option: T): void {
		if (!this.#options) {
			return;
		}

		const { optionComparer } = this.#options;

		this.#queryList$
			.pipe(
				observeOn(asyncScheduler),
				map((options) =>
					options.findIndex((el) => {
						const elOption = el.option();
						return isNotNil(elOption) && !el.disabled && !el.isHidden() && optionComparer(elOption, option);
					}),
				),
				filter((index) => index !== -1),
				take(1),
				takeUntilDestroyed(this.#destroyRef),
			)
			.subscribe((selectedIndex) => this.setActiveItem(selectedIndex));
	}

	#bindClueChange(clueChange$: Observable<string>): void {
		clueChange$.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe(() => {
			this.#hasSearchChanged = true;
		});
	}

	#bindActiveOptionIdChanged(activeOptionIdChanged$: EventEmitter<string>): void {
		const keyManager = this.#cdkKeyManager;
		if (!keyManager) {
			return;
		}

		keyManager.change
			.pipe(
				map(() => keyManager.activeItem?.idAttribute() ?? ''),
				takeUntilDestroyed(this.#destroyRef),
			)
			.subscribe((activeDescendant) => activeOptionIdChanged$.emit(activeDescendant));
	}

	/**
	 * Ensure always have the correct highlighted item:
	 * 	- reset to null if no options
	 * 	- set to first match if search has changed
	 * 	- set to first item if no active item
	 */
	#bindOptionsChange({ options }: CoreSelectKeyManagerOptions<T>): void {
		const keyManager = this.#cdkKeyManager;
		if (!keyManager) {
			return;
		}

		afterRenderEffect(
			() => {
				options(); // Track option change

				untracked(() => {
					if (this.#queryList().length === 0) {
						keyManager.setActiveItem(-1);
					} else if (this.#hasSearchChanged) {
						this.#setFirstMatchActive(keyManager);
					} else if (!keyManager.activeItem) {
						keyManager.setFirstItemActive();
					}
				});
			},
			{ injector: this.#injector },
		);
	}

	/**
	 * The first row the search matched, passing over the parents it lists only to hold their matched
	 * children: those come first in the tree, but are not what was searched for.
	 *
	 * Until a match is rendered the first reachable row stands in, and the search is not settled: a
	 * tree can redraw the rows of the previous search, all of them parents, while its own matches are
	 * on their way. Settling on that render would leave the highlight on a parent once they arrive.
	 */
	#setFirstMatchActive(keyManager: ActiveDescendantKeyManager<CoreSelectPanelElement<T>>): void {
		const index = this.#queryList().findIndex((item) => !item.disabled && !item.isHidden() && !item.searchContext());
		if (index === -1) {
			keyManager.setFirstItemActive();
			return;
		}
		this.#hasSearchChanged = false;
		keyManager.setActiveItem(index);
	}
}
