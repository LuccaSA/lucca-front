import { Component } from '@angular/core';

@Component({
	selector: 'app-inline-styles',
	template: `<div class="skeleton is-loading"><span class="skeleton-item"></span></div>`,
	styles: `
		.skeleton-item {
			margin-block-end: 1rem;
		}
	`,
	imports: [],
})
export class InlineStylesComponent {}
