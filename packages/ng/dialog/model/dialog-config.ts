import { AutoFocusTarget, DialogConfig } from '@angular/cdk/dialog';
import { ComponentType } from '@angular/cdk/overlay';
import { TemplateRef } from '@angular/core';
import { Observable } from 'rxjs';

const ɵdialogData = Symbol.for('luDialogData');
const ɵdialogResult = Symbol.for('luDialogResult');

/**
 * Carries the whole data type, `null` and `undefined` included: `injectDialogData` can only put the flag on the
 * non-nullable part of the data, since `null & ɵDialogDataFlag` is `never`.
 */
export type ɵDialogDataFlag<TData = unknown> = { [ɵdialogData]: TData };
export type ɵDialogResultFlag<R> = { [ɵdialogResult]: R };

type FlaggedData<V> = Extract<V, ɵDialogDataFlag>;

// Data typed unknown (injectDialogData() without a type) stays non-nullable, as the field the dialog reads
export type LuDialogData<T> = {
	[K in keyof T]: [FlaggedData<T[K]>] extends [never] ? never : FlaggedData<T[K]> extends ɵDialogDataFlag<infer TData> ? (unknown extends TData ? NonNullable<TData> : TData) : never;
}[keyof T];

type DialogRefProps<C> = { [K in keyof C]: C[K] extends ɵDialogResultFlag<unknown> ? K : never }[keyof C] & keyof C;
export type LuDialogResult<C> = DialogRefProps<C> extends never ? void : C[DialogRefProps<C>] extends ɵDialogResultFlag<infer T> ? T : void;

type BaseLuDialogConfig<C, TData = LuDialogData<C>> = {
	/**
	 * The component or template to put inside the dialog container
	 */
	content: ComponentType<C> | TemplateRef<C>;

	/**
	 * Data to pass to the component, will be required if the component used `injectDialogData` in a field, specifying the data that's needed.
	 */
	data: TData;

	/**
	 * Should we put a backdrop? Defaults to true
	 */
	modal?: boolean;

	/**
	 * Is this dialog a blocking popup that cannot be dismissed ?
	 *
	 * Defaults to false, setting this to true will also remove the close button in the header
	 * if you're using `lu-dialog-header`.
	 */
	alert?: boolean;

	/**
	 * Can be used if you don't have a header or aren't using the default one, to set an aria-label
	 * instead of aria-labelledby on the dialog container
	 */
	ariaLabel?: string;

	/**
	 * Autofocus target
	 *
	 * Defaults to the close button from the header, first-input is added by us to focus the first available input
	 * or the first input that is contained inside a node that has the `.luDialog-autofocus` class
	 */
	autoFocus?: AutoFocusTarget | 'first-input' | string;

	/**
	 * This provides a way to override any of the configuration parameters expected by cdk's `Dialog.open` method.
	 *
	 * WARNING: this will take full authority and override with your values no matter what's computed by LuDialogService,
	 * use with caution.
	 */
	cdkConfigOverride?: DialogConfig<C>;

	/**
	 * A hook function to determine if the current dialog can be closed or not, if provided.
	 *
	 * @param comp the instance of the component that's inside the dialog box.
	 */
	canClose?: (comp: C) => boolean | Observable<boolean>;

	/**
	 * A hook function to determine if the current dialog can be dismissed or not.
	 * Unlike `canClose`, this does not require a component instance and is suitable for template-based dialogs.
	 */
	canDismiss?: () => boolean | Observable<boolean>;

	/**
	 * Determine if the current dialog can be close by a click on backdrop or escape key
	 */
	canCloseWithBackdrop?: boolean;

	/**
	 * The size of the panel used for the dialog
	 */
	size?: LuDialogSize;

	/**
	 * Should it be a modal (default), a drawer? a drawer from bottom?
	 */
	mode?: 'default' | 'drawer' | 'drawer-from-bottom' | 'fancy' | 'sheet';

	/**
	 * Classes to add to the panel
	 */
	panelClasses?: string[];

	/**
	 * Should the dialog have a neutral background?
	 */
	surfaceDefault?: boolean;

	/**
	 * Declares the dialog as a zone followed by the components switched to container queries (ignored with the fitContent size)
	 */
	zone?: boolean;
};

export type LuDialogConfig<T, TData = LuDialogData<T>> = [TData] extends [never] ? Omit<BaseLuDialogConfig<T, TData>, 'data'> : BaseLuDialogConfig<T, TData>;

export type LuDialogSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'fitContent' | `maxContent` | 'fullScreen';
