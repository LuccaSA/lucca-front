import { Component, viewChild } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-view-child',
	imports: [ResourceCardComponent, ResourceCardLinkComponent],
	template: `
		<lu-resource-card>
			<a luResourceCardAction routerLink="queried">Requête</a>
		</lu-resource-card>
	`,
})
export class ViewChildComponent {
	readonly card = viewChild(ResourceCardComponent);
}
