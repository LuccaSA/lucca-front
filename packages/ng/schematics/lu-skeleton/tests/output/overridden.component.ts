import { Component } from '@angular/core';
import { SkeletonTextComponent } from '@lucca-front/ng/skeleton';

@Component({
	selector: 'app-overridden',
	templateUrl: './overridden.component.html',
	styleUrl: './overridden.component.scss',
	imports: [SkeletonTextComponent],
})
export class OverriddenComponent {}
