import { Component } from '@angular/core';
import { ResourceCardComponent as RC, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-aliased-import',
	imports: [RC, ResourceCardLinkComponent],
	template: `
		<lu-resource-card>
			<a luResourceCardAction routerLink="aliased">Alias</a>
		</lu-resource-card>
	`,
})
export class AliasedImportComponent {}
