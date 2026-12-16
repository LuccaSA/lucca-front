import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-first',
	imports: [ResourceCardComponent, ResourceCardLinkComponent],
	template: `
		<lu-resource-card>
			<a luResourceCardAction routerLink="first">Premier</a>
		</lu-resource-card>
	`,
})
export class FirstComponent {}

@Component({
	selector: 'app-second',
	imports: [ResourceCardComponent, ResourceCardLinkComponent],
	template: `
		<lu-resource-card>
			<a luResourceCardAction routerLink="second">Second</a>
		</lu-resource-card>
	`,
})
export class SecondComponent {}
