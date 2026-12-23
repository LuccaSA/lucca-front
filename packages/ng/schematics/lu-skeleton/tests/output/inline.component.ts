import { Component } from '@angular/core';
import { SkeletonShapeComponent, SkeletonTextComponent } from '@lucca-front/ng/skeleton';

@Component({
	selector: 'app-inline',
	template: `
		<div>
			<lu-skeleton-shape shape="circle" />
			<lu-skeleton-text />
		</div>
	`,
	imports: [SkeletonTextComponent, SkeletonShapeComponent],
})
export class InlineComponent {}
