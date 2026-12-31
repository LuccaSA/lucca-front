import { Component } from '@angular/core';
import * as Cards from '@lucca-front/ng/card';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-namespace',
	template: `<lu-card><a href="/home" luCardAction>Home</a></lu-card>`,
	imports: [Cards.CardComponent, ResourceCardComponent, ResourceCardLinkComponent],
})
export class NamespaceComponent {}
