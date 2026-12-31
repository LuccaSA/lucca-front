import { FocusTrap, InteractivityChecker } from '@angular/cdk/a11y';
import { DOCUMENT } from '@angular/common';
import { inject, Injector, NgZone } from '@angular/core';

export class PopoverFocusTrap extends FocusTrap {
	override startAnchorListener = () => {
		this.triggerElement.focus();
		return true;
	};

	override endAnchorListener = () => {
		this.triggerElement.focus();
		return true;
	};

	constructor(
		element: HTMLElement,
		private triggerElement: HTMLElement,
		private injector: Injector,
		private checker = inject(InteractivityChecker),
	) {
		super(element, checker, inject(NgZone), inject(DOCUMENT), true, injector);
	}

	/** Whether `focusInitialElement` would find something to focus, without moving the focus. */
	canReceiveFocus(): boolean {
		// Like the CDK, an initial target only has to be focusable, and takes over the rest of the panel
		const initialElement = this._element.querySelector<HTMLElement>('[cdk-focus-initial], [cdkFocusInitial]');
		if (initialElement) {
			return this.checker.isFocusable(initialElement) || this.#hasTabbableDescendant(initialElement);
		}
		return this.#hasTabbableDescendant(this._element);
	}

	#hasTabbableDescendant(root: HTMLElement): boolean {
		return Array.from(root.querySelectorAll<HTMLElement>('*')).some((element) => this.checker.isFocusable(element) && this.checker.isTabbable(element));
	}
}
