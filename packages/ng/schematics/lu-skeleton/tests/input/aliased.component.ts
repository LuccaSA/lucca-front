import { Component } from '@angular/core';
import { SkeletonTextComponent as TextSkeleton } from '@lucca-front/ng/skeleton';

@Component({
	selector: 'app-aliased',
	template: `<div class="skeleton is-loading"><span class="skeleton-item"></span></div>`,
	imports: [],
})
export class AliasedComponent {}
