import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-defer',
	imports: [ResourceCardComponent, ResourceCardLinkComponent],
	template: `
		@defer {
			<lu-resource-card>
				<a luResourceCardAction routerLink="reports">Rapports</a>
			</lu-resource-card>
		} @placeholder {
			<lu-resource-card>
				<div class="skeleton-item"></div>
			</lu-resource-card>
		}
	`,
})
export class DeferComponent {}
