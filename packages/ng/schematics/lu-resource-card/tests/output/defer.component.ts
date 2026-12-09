import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';
import { CardActionDirective, CardComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-defer',
	imports: [ResourceCardComponent, ResourceCardLinkComponent, CardComponent, CardActionDirective],
	template: `
		@defer {
			<lu-card>
				<a luCardAction routerLink="reports">Rapports</a>
			</lu-card>
		} @placeholder {
			<lu-resource-card>
				<div class="skeleton-item"></div>
			</lu-resource-card>
		}
	`,
})
export class DeferComponent {}
