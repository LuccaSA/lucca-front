import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

const SHARED_IMPORTS = [ResourceCardComponent, ResourceCardLinkComponent];

@Component({
	selector: 'app-shared-imports',
	imports: SHARED_IMPORTS,
	template: `
		<lu-resource-card>
			<a luResourceCardAction routerLink="shared">Partagé</a>
		</lu-resource-card>
	`,
})
export class SharedImportsComponent {}
