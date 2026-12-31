import { Component } from '@angular/core';
import * as Cards from '@lucca-front/ng/card';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-namespace',
	template: `<lu-resource-card><a href="/home" luResourceCardAction>Home</a></lu-resource-card>`,
	imports: [Cards.CardComponent, ResourceCardComponent, ResourceCardLinkComponent],
})
export class NamespaceComponent {}
