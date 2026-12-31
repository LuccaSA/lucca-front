import { Component } from '@angular/core';
import { SkeletonShapeComponent, SkeletonTextComponent } from '@lucca-front/ng/skeleton';

@Component({
	selector: 'app-converted',
	templateUrl: './converted.component.html',
	imports: [SkeletonTextComponent, SkeletonShapeComponent],
})
export class ConvertedComponent {}
