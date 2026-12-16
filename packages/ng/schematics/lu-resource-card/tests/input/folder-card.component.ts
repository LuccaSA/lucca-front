import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';

@Component({
	selector: 'app-folder-card',
	imports: [ResourceCardComponent, ResourceCardLinkComponent],
	template: `
		<lu-resource-card>
			<a luResourceCardAction [routerLink]="folder.id">{{ folder.name }}</a>
			<button type="button" luButton="ghost" resourceCardAction [luDropdown]="menu">
				<lu-icon icon="menuDots" alt="Actions" />
			</button>
		</lu-resource-card>
	`,
})
export class FolderCardComponent {}
