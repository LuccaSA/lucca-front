import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent, ResourceCardWrapperComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-not-converted',
	templateUrl: './not-converted.component.html',
	imports: [ResourceCardComponent, ResourceCardWrapperComponent, ResourceCardLinkComponent],
})
export class NotConvertedComponent {}
