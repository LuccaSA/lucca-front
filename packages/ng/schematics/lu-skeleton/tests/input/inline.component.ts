import { Component } from '@angular/core';
import { SkeletonTextComponent } from '@lucca-front/ng/skeleton';

@Component({
	selector: 'app-inline',
	template: `
		<div class="skeleton is-loading">
			<span class="skeleton-item mod-circle"></span>
			<span class="skeleton-item"></span>
		</div>
	`,
	imports: [SkeletonTextComponent],
})
export class InlineComponent {}
