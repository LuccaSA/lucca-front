import { Component } from '@angular/core';
import { BubbleIconComponent } from '@lucca-front/ng/bubble-icon';
import { ResourceCardComponent, ResourceCardLinkComponent, ResourceCardWrapperComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-template-url',
	imports: [ResourceCardWrapperComponent, ResourceCardComponent, ResourceCardLinkComponent, BubbleIconComponent],
	templateUrl: './template-url.component.html',
})
export class TemplateUrlComponent {}
