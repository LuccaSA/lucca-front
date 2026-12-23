import { Component } from '@angular/core';
import { ResourceCardButtonComponent, ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-mixed',
	templateUrl: './mixed.component.html',
	imports: [ResourceCardComponent, ResourceCardLinkComponent, ResourceCardButtonComponent],
})
export class MixedComponent {}
