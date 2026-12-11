import { DIALOG_DATA } from '@angular/cdk/dialog';
import { inject } from '@angular/core';
import { ɵDialogDataFlag, ɵDialogResultFlag } from './dialog-config';
import { LuDialogRef, LuDialogSelfRef } from './dialog-ref';

export function injectDialogData<TData>(): (NonNullable<TData> & ɵDialogDataFlag<TData>) | Extract<TData, null | undefined> {
	return inject<(NonNullable<TData> & ɵDialogDataFlag<TData>) | Extract<TData, null | undefined>>(DIALOG_DATA);
}

export function injectDialogRef<R = void>(): LuDialogSelfRef<R> & ɵDialogResultFlag<R> {
	return inject<LuDialogSelfRef<R>>(LuDialogRef) as LuDialogSelfRef<R> & ɵDialogResultFlag<R>;
}
