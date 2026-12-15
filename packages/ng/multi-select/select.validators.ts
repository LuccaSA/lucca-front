import { AbstractControl, ValidationErrors } from '@angular/forms';
import { metadata, PathKind, REQUIRED, requiredError, SchemaPath, SchemaPathRules, validate } from '@angular/forms/signals';
import { LuMultiSelection } from './select.model';

const required = (control: AbstractControl<LuMultiSelection<unknown>>): ValidationErrors | null => {
	if (!control.value || control.value.mode === 'none') {
		return { required: true };
	}
	return null;
};

export const LuMultiSelectionValidators = {
	required,
};

/**
 * Signal forms validator that requires a multi-selection to hold at least one option.
 * Reports a `required` error otherwise, and marks the field as required.
 * Use it instead of the native `required` validator, which accepts the empty `{ mode: 'none' }` selection.
 */
export function multiSelectionRequired<TValue extends LuMultiSelection<unknown> | null, TPathKind extends PathKind = PathKind.Root>(
	path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>,
): void {
	metadata(path, REQUIRED, () => true);
	validate(path, ({ value }) => {
		const selection = value();
		return !selection || selection.mode === 'none' ? requiredError() : undefined;
	});
}
