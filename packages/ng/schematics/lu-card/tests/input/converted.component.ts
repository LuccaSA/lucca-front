import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@lucca-front/ng/icon';
import {
	ResourceCardButtonComponent,
	ResourceCardComponent,
	ResourceCardLinkComponent,
	ResourceCardWrapperComponent,
} from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-converted',
	templateUrl: './converted.component.html',
	imports: [RouterLink, IconComponent, ResourceCardComponent, ResourceCardWrapperComponent, ResourceCardLinkComponent, ResourceCardButtonComponent],
})
export class ConvertedComponent {}
