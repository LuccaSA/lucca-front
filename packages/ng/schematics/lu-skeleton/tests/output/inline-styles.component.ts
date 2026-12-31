import { Component } from '@angular/core';
import { SkeletonTextComponent } from '@lucca-front/ng/skeleton';

@Component({
	selector: 'app-inline-styles',
	template: `<div><lu-skeleton-text /></div>`,
	styles: `
		.skeleton-item {
			margin-block-end: 1rem;
		}
	`,
	imports: [SkeletonTextComponent],
})
export class InlineStylesComponent {}
