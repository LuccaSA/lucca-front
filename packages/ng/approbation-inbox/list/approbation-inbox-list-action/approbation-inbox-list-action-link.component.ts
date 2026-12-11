import { DOCUMENT } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, effect, inject, Injector, input, untracked, ViewEncapsulation } from '@angular/core';
import { injectMediaMinBreakpoint } from '@lucca-front/ng/core';
import { LuDialogService, provideLuDialog } from '@lucca-front/ng/dialog';
import { ApprobationInboxDetailDialogComponent } from '../../detail/approbation-inbox-detail-dialog/approbation-inbox-detail-dialog.component';
import { APPROBATION_INBOX_LIST_INSTANCE } from '../approbation-inbox-list/token';

@Component({
	selector: 'a[lu-approbation-inbox-list-action]',
	template: '<ng-content />',
	encapsulation: ViewEncapsulation.None,
	host: {
		class: 'approbationInbox-list-content-items-item-content-action',
		'[attr.aria-current]': 'detailDisplayed() && current() ? "page" : null',
		'[attr.role]': '!detailDisplayed() ? "button" : null',
		'(click)': 'detailDisplayed() ? null : openDialog($event)',
	},
	providers: [provideLuDialog()],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprobationInboxLinkComponent {
	private readonly listInstance = inject(APPROBATION_INBOX_LIST_INSTANCE);
	readonly current = input(false, { transform: booleanAttribute });
	readonly dialogService = inject(LuDialogService);
	readonly #injector = inject(Injector);
	readonly #document = inject(DOCUMENT);

	// The detail is opened in a dialog when the styles hide it next to the list
	readonly detailDisplayed = computed(() => this.listInstance.detailsComponent().displayed());

	// The dialog is an overlay on the screen: its shape follows the screen, a sheet on a narrow one, a drawer on a wider one
	readonly mediaMinM = injectMediaMinBreakpoint('M');

	openDialog($event: Event) {
		$event.preventDefault();
		const detail = this.listInstance.detailsComponent();
		detail.openedInDialog.set(true);
		detail.headerRef()?.openedInDialog.set(true);
		const dialogRef = this.dialogService.open({
			content: ApprobationInboxDetailDialogComponent,
			data: {
				detailsRef: detail,
			},
			...(this.mediaMinM() ? { size: 'M', mode: 'drawer' } : { size: 'maxContent', mode: 'sheet' }),
			surfaceDefault: true,
		});
		// POC — the detail is displayed again next to the list (wider screen or zone): the dialog closes, its content goes back to the detail.
		// Only once the running transitions are over: a navigation or a panel that slides can make the zone wider for a moment.
		let closed = false;
		const afterTwoFrames = (callback: () => void) => requestAnimationFrame(() => requestAnimationFrame(callback));
		const closeWhenDetailDisplayed = effect(
			() => {
				if (detail.displayed()) {
					// The transitions started by the same change only exist from the next frames
					afterTwoFrames(() => {
						const transitions = this.#document.getAnimations().filter((animation) => animation instanceof CSSTransition);
						void Promise.allSettled(transitions.map((transition) => transition.finished)).then(() =>
							// The resize observer of the detail has measured its final width
							afterTwoFrames(() => {
								if (!closed && untracked(detail.displayed)) {
									dialogRef.dismiss();
								}
							}),
						);
					});
				}
			},
			{ injector: this.#injector },
		);
		// POC — the screen crosses M while the dialog is open (the detail is still hidden, by a narrow zone): the dialog changes shape
		const followScreen = effect(
			() => {
				if (this.mediaMinM()) {
					dialogRef.cdkRef.removePanelClass(['mod-fromBottom', 'mod-sheet']);
					dialogRef.resize('M');
				} else {
					dialogRef.cdkRef.addPanelClass(['mod-fromBottom', 'mod-sheet']);
					dialogRef.resize('maxContent');
				}
			},
			{ injector: this.#injector },
		);
		// POC — see openedInDialog
		dialogRef.closed$.subscribe(() => {
			closed = true;
			closeWhenDetailDisplayed.destroy();
			followScreen.destroy();
			detail.openedInDialog.set(false);
			detail.headerRef()?.openedInDialog.set(false);
		});
	}
}
