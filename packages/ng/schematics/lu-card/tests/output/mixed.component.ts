import { Component } from '@angular/core';
import { ResourceCardButtonComponent, ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';
import { CardActionDirective, CardComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-mixed',
	templateUrl: './mixed.component.html',
	imports: [ResourceCardComponent, ResourceCardLinkComponent, ResourceCardButtonComponent, CardComponent, CardActionDirective],
})
export class MixedComponent {}
