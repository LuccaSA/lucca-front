import { AbstractControl, ValidatorFn } from '@angular/forms';
import { PathKind, SchemaPath, SchemaPathRules, validate } from '@angular/forms/signals';
import { isNil } from '@lucca-front/ng/core';
import { INVARIANT_CULTURE_CODE, MultilanguageTranslation } from './model/multilanguage-translation';

export function areAllLanguagesFilled(model: MultilanguageTranslation[]): boolean {
	return model.every((row) => row.value?.length > 0);
}

export function isInvariantFilled(model: MultilanguageTranslation[]): boolean {
	const invariantTranslation = model.find((row) => row.cultureCode === INVARIANT_CULTURE_CODE);
	return !isNil(invariantTranslation) && invariantTranslation.value?.length > 0;
}

export const MultiLanguageInputValidators: Record<'allLanguagesRequired' | 'invariantRequired', ValidatorFn> = {
	allLanguagesRequired: (control: AbstractControl<MultilanguageTranslation[]>) => (areAllLanguagesFilled(control.value) ? null : { missingLang: true }),
	invariantRequired: (control: AbstractControl<MultilanguageTranslation[]>) => (isInvariantFilled(control.value) ? null : { missingInvariant: true }),
};

/**
 * Signal forms validator that requires every language to be filled.
 * Reports a `missingLang` error otherwise.
 */
export function allLanguagesRequired<TValue extends MultilanguageTranslation[], TPathKind extends PathKind = PathKind.Root>(path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>): void {
	validate(path, ({ value }) => (areAllLanguagesFilled(value()) ? undefined : { kind: 'missingLang' }));
}

/**
 * Signal forms validator that requires the invariant value to be filled.
 * Reports a `missingInvariant` error otherwise.
 */
export function invariantRequired<TValue extends MultilanguageTranslation[], TPathKind extends PathKind = PathKind.Root>(path: SchemaPath<TValue, SchemaPathRules.Supported, TPathKind>): void {
	validate(path, ({ value }) => (isInvariantFilled(value()) ? undefined : { kind: 'missingInvariant' }));
}
