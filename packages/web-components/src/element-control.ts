import { ComponentRef, ModelSignal, OutputRef } from '@angular/core';
import { FormFieldComponent } from '@lucca-front/ng/form-field';

/**
 * A form component, which implements the signal forms `FormValueControl` contract: a `value` model, and a `touch`
 * output when the user leaves it.
 */
export interface FormValueControlComponent {
	value: ModelSignal<unknown>;
	touch?: OutputRef<void>;
}

// Same as the `required` validator of Angular forms
function isEmpty(value: unknown): boolean {
	return value === null || value === undefined || ((typeof value === 'string' || Array.isArray(value)) && value.length === 0);
}

/**
 * Stands in for `[formField]` / `ngModel` on a custom element: exposes the `value` model of form components to the page as
 * `element.value` and a `valueChange` event, keeps that value when Angular Elements recreates the component (the element
 * was moved), and supports the `required` attribute in a `lu-form-field`.
 */
export class ElementControl {
	readonly #element: HTMLElement;
	#component: FormValueControlComponent | null = null;
	#value: unknown = undefined;
	// Whether the page or the component set a value, given back to a recreated component
	#hasValue = false;
	#touched = false;
	#required = false;
	// The form field to set the invalid state on, unless the page sets it
	#formField: (HTMLElement & { invalid: boolean }) | null = null;

	constructor(element: HTMLElement) {
		this.#element = element;
	}

	get value(): unknown {
		return this.#component ? this.#component.value() : this.#value;
	}

	/**
	 * Binds a newly created component: Angular Elements recreates the component when the element is moved.
	 * Gives it back the last value, or keeps its own when there is none yet.
	 */
	connect(componentRef: ComponentRef<FormValueControlComponent>): void {
		const component = componentRef.instance;
		if (component === this.#component) {
			return;
		}
		this.#component = component;
		componentRef.onDestroy(() => {
			if (this.#component === component) {
				this.#component = null;
			}
		});

		if (this.#hasValue) {
			componentRef.setInput('value', this.#value);
		} else {
			this.#value = component.value();
		}

		// Completed with the component. Emits the changes made by the component only, as `ngModelChange`.
		component.value.subscribe((value) => {
			this.setValue(value);
			this.#element.dispatchEvent(new CustomEvent('valueChange', { detail: value }));
		});
		component.touch?.subscribe(() => {
			this.#touched = true;
			this.#updateInvalid();
		});
	}

	/**
	 * Keeps the value set by the page or by the component.
	 */
	setValue(value: unknown): void {
		this.#value = value;
		this.#hasValue = true;
		this.#updateInvalid();
	}

	/**
	 * `lu-form-field` reads the required and invalid states from the controls of its template, which a control in another
	 * custom element is not: set them on the closest form field instead.
	 */
	linkFormField(formField: { element: HTMLElement; instance: FormFieldComponent } | null): void {
		this.#required = this.#element.hasAttribute('required');
		this.#formField = null;

		if (!formField) {
			return;
		}
		formField.instance.forceInputRequired.set(this.#required);
		// The page controls the invalid state itself
		if (formField.element.hasAttribute('invalid')) {
			return;
		}
		// Like a form field around `ngModel`: invalid once touched. Set through the element's `invalid` input.
		this.#formField = formField.element as HTMLElement & { invalid: boolean };
		this.#updateInvalid();
	}

	#updateInvalid(): void {
		if (this.#formField) {
			this.#formField.invalid = this.#required && this.#touched && isEmpty(this.#value);
		}
	}
}
