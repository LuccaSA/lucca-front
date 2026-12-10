import { FocusTrap, FocusTrapFactory } from '@angular/cdk/a11y';
import { CdkDialogContainer } from '@angular/cdk/dialog';
import { CdkPortalOutlet } from '@angular/cdk/portal';
import { ChangeDetectionStrategy, Component, inject, Injectable, ViewEncapsulation } from '@angular/core';
import { Observable, Subject } from 'rxjs';

/** Creates focus traps that keep their Tab stops off, so that Tab can leave the dialog */
@Injectable()
class DisabledFocusTrapFactory extends FocusTrapFactory {
	override create(element: HTMLElement, deferCaptureElements?: boolean): FocusTrap {
		const focusTrap = super.create(element, deferCaptureElements);
		focusTrap.enabled = false;
		return focusTrap;
	}
}

/**
 * Container of a dialog opened with `modal: false`: the page behind it stays usable, so Tab can leave the dialog
 * and the page stays exposed to assistive technologies.
 */
@Component({
	selector: 'lu-non-modal-dialog-container',
	template: '<ng-template cdkPortalOutlet />',
	imports: [CdkPortalOutlet],
	// Under its own token, so that the content of the dialog, and the dialogs it opens, keep the default focus trap
	providers: [DisabledFocusTrapFactory],
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
})
export class NonModalDialogContainerComponent extends CdkDialogContainer {
	// The CDK hides the rest of the page from assistive technologies once the first dialog reports its focus as trapped:
	// this one never does, as its subject is complete from the start.
	override _focusTrapped: Observable<void> = completedSubject();

	protected override _focusTrapFactory: FocusTrapFactory = inject(DisabledFocusTrapFactory);
}

function completedSubject(): Subject<void> {
	const subject = new Subject<void>();
	subject.complete();
	return subject;
}
