import { ChangeDetectorRef, Injector } from '@angular/core';
import { ControlValueAccessor, FormControl, NgControl, ValidatorFn, Validators } from '@angular/forms';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { Subscription } from 'rxjs';

/**
 * Stands in for `ngModel` / `formControl` on a custom element: form components inject `NgControl` and
 * expose their value through `ControlValueAccessor` only. Exposes that value to the page as `element.value`
 * and a `valueChange` event, and supports the `required` attribute.
 */
export class ElementControl extends NgControl {
	readonly #element: HTMLElement;
	/**
	 * False for components with their own `value` model, which already emits `valueChange`
	 */
	readonly #exposesValue: boolean;
	readonly #control = new FormControl<unknown>(null);
	#accessor: ControlValueAccessor | null = null;
	#registerOnChange: ControlValueAccessor['registerOnChange'] | null = null;
	#requiredValidator: ValidatorFn = Validators.required;

	constructor(element: HTMLElement, exposesValue: boolean) {
		super();
		this.#element = element;
		this.#exposesValue = exposesValue;
	}

	override get control(): FormControl<unknown> {
		return this.#control;
	}

	override viewToModelUpdate(): void {
		// The value is propagated by the accessor's `onChange` callback
	}

	/**
	 * Binds the accessor of a newly created component: Angular Elements recreates the component when the element is moved.
	 * Like `ngModel`, always writes an initial value: the component's own `value` when it has one.
	 */
	connect(accessor: ControlValueAccessor, ownValue: unknown): void {
		if (accessor === this.#accessor) {
			return;
		}
		this.#accessor = accessor;
		this.valueAccessor = accessor;
		this.#requiredValidator = Validators.required;
		if (!this.#exposesValue) {
			this.syncOwnValue(ownValue);
		}
		this.#bindAccessor(accessor);
		accessor.registerOnTouched(() => this.#control.markAsTouched());
	}

	#bindAccessor(accessor: ControlValueAccessor): void {
		this.#registerOnChange = accessor.registerOnChange;
		accessor.writeValue(this.#control.value);
		accessor.registerOnChange((value: unknown) => {
			this.#control.setValue(value, { emitModelToViewChange: false });
			if (this.#exposesValue) {
				this.#element.dispatchEvent(new CustomEvent('valueChange', { detail: value }));
			}
		});
	}

	/**
	 * In a template, directives are created before `ngModel` binds the accessor: binds it again when those given by the
	 * page replaced its methods to publish another value (`legalEntitiesEstablishments`), along with the validator of
	 * `required` for that value.
	 */
	onDirectivesCreated(requiredValidator: ValidatorFn = Validators.required): void {
		this.#requiredValidator = requiredValidator;
		if (this.#accessor && this.#accessor.registerOnChange !== this.#registerOnChange) {
			this.#bindAccessor(this.#accessor);
		}
		this.#updateRequired();
	}

	#updateRequired(): void {
		this.#control.setValidators(this.#element.hasAttribute('required') ? this.#requiredValidator : null);
		this.#control.updateValueAndValidity();
	}

	setValue(value: unknown): void {
		this.#control.setValue(value);
		this.#accessor?.writeValue(value);
	}

	/**
	 * For components with their own `value` model: keeps the control in sync with a value set on the component
	 * (required state included).
	 */
	syncOwnValue(value: unknown): void {
		this.#control.setValue(value, { emitModelToViewChange: false });
	}

	#formFieldSubscription: Subscription | null = null;

	/**
	 * `lu-form-field` reads the required and invalid states from the controls of its template, which a control in another
	 * custom element is not: set them on the closest form field instead.
	 */
	linkFormField(formField: { element: HTMLElement; instance: FormFieldComponent; injector: Injector } | null): void {
		this.#formFieldSubscription?.unsubscribe();
		this.#formFieldSubscription = null;

		this.#updateRequired();

		if (!formField) {
			return;
		}
		formField.instance.forceInputRequired.set(this.#element.hasAttribute('required'));
		// The form field reads the length of the value (its `counter`) when checked, which the input's own changes do not
		// trigger: it is another Angular root
		const changeDetector = formField.injector.get(ChangeDetectorRef);
		// Like a form field around `ngModel`: invalid once touched, unless the page controls the invalid state itself. Set
		// through the element's `invalid` input.
		const controlsInvalid = !formField.element.hasAttribute('invalid');
		const fieldElement = formField.element as HTMLElement & { invalid: boolean };
		const update = () => {
			changeDetector.markForCheck();
			if (controlsInvalid) {
				fieldElement.invalid = this.#control.invalid && this.#control.touched;
			}
		};
		update();
		this.#formFieldSubscription = this.#control.events.subscribe(update);
	}
}
