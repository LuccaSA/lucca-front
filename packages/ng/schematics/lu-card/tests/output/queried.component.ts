import { Component, viewChild } from '@angular/core';
import { ResourceCardComponent } from '@lucca-front/ng/resource-card';
import { CardActionDirective, CardComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-queried',
	template: `<lu-card><a href="/home" luCardAction>Home</a></lu-card>`,
	imports: [ResourceCardComponent, CardComponent, CardActionDirective],
})
export class QueriedComponent {
	readonly card = viewChild(ResourceCardComponent);
}
