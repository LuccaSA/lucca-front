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

	hasTabbableElement(): boolean {
		return Array.from(this._element.querySelectorAll<HTMLElement>('*')).some((element) => this.checker.isFocusable(element) && this.checker.isTabbable(element));
	}
}
