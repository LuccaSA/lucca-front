import { Component } from '@angular/core';
import { SkeletonTextComponent as TextSkeleton } from '@lucca-front/ng/skeleton';

@Component({
	selector: 'app-aliased',
	template: `<div><lu-skeleton-text /></div>`,
	imports: [TextSkeleton],
})
export class AliasedComponent {}
