import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, ViewEncapsulation } from '@angular/core';
import { ContainerComponent } from '@lucca-front/ng/container';
import { getIntl } from '@lucca-front/ng/core';
import { DialogComponent, DialogContentComponent, DialogFooterComponent, DialogHeaderComponent, injectDialogData } from '@lucca-front/ng/dialog';
import { ApprobationInboxDetailComponent } from '../approbation-inbox-detail/approbation-inbox-detail.component';
import { LU_APPROBATION_INBOX_DETAIL_HEADER_TRANSLATIONS } from '../approbation-inbox-detail-header/approbation-inbox-detail-header.translate';

@Component({
	selector: 'lu-approbation-inbox-detail-dialog',
	imports: [DialogComponent, DialogContentComponent, DialogFooterComponent, DialogHeaderComponent, NgTemplateOutlet, ContainerComponent],
	templateUrl: './approbation-inbox-detail-dialog.component.html',
	encapsulation: ViewEncapsulation.None,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprobationInboxDetailDialogComponent {
	dialogData = injectDialogData<{ detailsRef: ApprobationInboxDetailComponent }>();

	// POC — a generic title, like in the sheet demo: the title of the request is already in the header of the detail, below.
	// It comes from the header, whose [intl] the application can override; the default one when no header is projected.
	readonly #defaultIntl = getIntl(LU_APPROBATION_INBOX_DETAIL_HEADER_TRANSLATIONS);
	readonly label = computed(() => this.dialogData.detailsRef.headerRef()?.intl().dialogTitle ?? this.#defaultIntl.dialogTitle);
}
