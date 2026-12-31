import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-inline',
	template: `<lu-resource-card><a href="/home" luResourceCardAction>Home</a></lu-resource-card>`,
	imports: [ResourceCardComponent, ResourceCardLinkComponent],
})
export class InlineComponent {}
