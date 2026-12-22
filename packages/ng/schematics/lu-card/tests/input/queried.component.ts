import { Component, viewChild } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-queried',
	template: `<lu-resource-card><a href="/home" luResourceCardAction>Home</a></lu-resource-card>`,
	imports: [ResourceCardComponent, ResourceCardLinkComponent],
})
export class QueriedComponent {
	readonly card = viewChild(ResourceCardComponent);
}
