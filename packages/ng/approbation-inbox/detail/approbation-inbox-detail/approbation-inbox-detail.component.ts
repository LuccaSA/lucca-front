import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChild, DestroyRef, ElementRef, inject, input, signal, TemplateRef, viewChild, ViewEncapsulation } from '@angular/core';
import { ContainerComponent } from '@lucca-front/ng/container';
import { LuDialogRef } from '@lucca-front/ng/dialog';
import { ApprobationInboxHeaderComponent } from '../approbation-inbox-detail-header/approbation-inbox-detail-header.component';

@Component({
	selector: 'lu-approbation-inbox-detail',
	templateUrl: './approbation-inbox-detail.component.html',
	styleUrl: './approbation-inbox-detail.component.scss',
	encapsulation: ViewEncapsulation.None,
	imports: [ContainerComponent, NgTemplateOutlet],
	host: {
		class: 'approbationInbox-detail',
		role: 'region',
		'[attr.aria-labelledby]': 'titleId()',
		'[class.mod-insideDialog]': 'insideDialog()',
	},
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApprobationInboxDetailComponent {
	protected readonly dialogRef = inject(LuDialogRef, { optional: true });

	readonly insideDialog = input(this.dialogRef !== null, { transform: booleanAttribute });

	readonly headerRef = contentChild(ApprobationInboxHeaderComponent);

	readonly content = viewChild<TemplateRef<unknown>>('contentTpl');
	readonly header = viewChild<TemplateRef<unknown>>('headerTpl');

	readonly titleId = computed(() => this.headerRef()?.titleId);

	/**
	 * Whether the detail is displayed next to the list. The styles decide, from the width of the screen or of a zone:
	 * a hidden detail (display: none) measures 0, and the list then opens it in a dialog.
	 */
	readonly displayed = signal(true);

	/**
	 * POC — not meant to be merged as is (fix to bring from master).
	 * The projected content can only be rendered in one place: while the dialog shows it, the detail does not.
	 * Rendering it again when the dialog closes brings the content back into the detail.
	 */
	readonly openedInDialog = signal(false);

	constructor() {
		const observer = new ResizeObserver(([entry]) => this.displayed.set(entry.contentRect.width > 0));
		observer.observe(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
		inject(DestroyRef).onDestroy(() => observer.disconnect());
	}
}
