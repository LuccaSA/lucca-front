import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-overridden',
	templateUrl: './overridden.component.html',
	styleUrl: './overridden.component.scss',
	imports: [ResourceCardComponent, ResourceCardLinkComponent],
})
export class OverriddenComponent {}
