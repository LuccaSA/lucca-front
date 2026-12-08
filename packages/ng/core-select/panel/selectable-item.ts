import { Highlightable } from '@angular/cdk/a11y';
import { computed, Directive, ElementRef, inject, input, model, OnDestroy, output, signal, untracked } from '@angular/core';
import { ALuSelectInputComponent } from '../input/select-input.component';
import { CoreSelectKeyManager } from './key-manager';
import { CoreSelectPanelInstance, SELECT_PANEL_INSTANCE } from './panel.instance';

@Directive({
	selector: '[luCoreSelectPanelElement]',
	exportAs: 'luCoreSelectPanelElement',
	host: {
		'[class.is-highlighted]': 'isHighlighted()',
		'(mouseover)': 'onMouseOver($event)',
		role: 'presentation',
	},
})
export class CoreSelectPanelElement<T> implements Highlightable, OnDestroy {
	readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

	readonly #panelRef = inject<CoreSelectPanelInstance<T>>(SELECT_PANEL_INSTANCE);
	readonly #keyManager = inject<CoreSelectKeyManager<T>>(CoreSelectKeyManager, { optional: true });

	readonly #selectRef = inject<ALuSelectInputComponent<T, T>>(ALuSelectInputComponent);

	readonly id = signal<string>('');

	readonly elementId = input<string>('');

	readonly idAttribute = computed(() => this.id() || this.elementId());

	readonly isSelected = model(false);

	/**
	 * Partial selection of the rows this one stands for: a parent some — but not all — of whose
	 * children are selected. Rendered as the checkbox mixed state, which the listbox option
	 * exposes on `aria-checked` instead of `aria-selected`.
	 */
	readonly isMixed = model(false);

	readonly option = input<T>();

	readonly disabledInput = input<boolean>(false, { alias: 'disabled' });

	/**
	 * Set through `disabled` by the option's own context (`luDisabledOption`). Kept apart from the
	 * input so neither overrides the other: a row is disabled as soon as one of them says so.
	 */
	readonly disabledRef = signal(false);

	/**
	 * Set on a row an ancestor keeps folded. Such a row is hidden by the stylesheet, so the key
	 * manager has to skip it: it stays registered and in the DOM, which is what lets the content
	 * query that detects children keep resolving.
	 */
	readonly isHidden = input(false);

	/**
	 * Set on a row a search lists only to hold the rows it matched below it. The key manager passes
	 * over it when a new search sets the highlight, so Enter picks the match and not its parent.
	 */
	readonly searchContext = input(false);

	readonly isHighlighted = signal(false);

	selected = output<void>();

	get disabled() {
		return this.disabledInput() || this.disabledRef();
	}

	set disabled(disabled: boolean) {
		this.disabledRef.set(disabled);
	}

	constructor() {
		this.#panelRef.options.set([...this.#panelRef.options(), this]);
	}

	ngOnDestroy(): void {
		this.#panelRef.options.set(this.#panelRef.options().filter((opt) => opt !== this));
	}

	setActiveStyles(): void {
		this.isHighlighted.set(true);
		const option = this.option();
		if (option !== undefined) {
			this.#selectRef.highlightedOption.emit(option);
		}
	}

	setInactiveStyles(): void {
		this.isHighlighted.set(false);
	}

	onMouseOver(event: MouseEvent): void {
		if (!this.#keyManager || this.disabled || !untracked(this.#panelRef.pointerNavigation)) {
			return;
		}

		// Tree options nest their children inside their own host, so the event bubbles through every
		// ancestor option. mouseover (unlike mouseenter) re-fires as the pointer moves, so activate
		// only the option whose own row is directly under the pointer. Keying off the row — and not
		// the host — mirrors the native `.listboxOption-content:hover`: the gap between nested options
		// lives in the wrapper, not in any row, so hovering it must not highlight the parent.
		const row = (event.target as HTMLElement).closest('.listboxOption-content');
		if (!row || row.closest('[luCoreSelectPanelElement]') !== this.elementRef.nativeElement) {
			return;
		}

		this.#keyManager.setActiveItemByElement(this);
	}
}
