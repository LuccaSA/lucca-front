import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent, ResourceCardWrapperComponent } from '@lucca-front/ng/resource-card';
import { FolderCardComponent } from './folder-card.component';

@Component({
	selector: 'app-folder-list',
	imports: [ResourceCardComponent, ResourceCardWrapperComponent, ResourceCardLinkComponent, FolderCardComponent],
	template: `
		<lu-resource-card-wrapper>
			<lu-resource-card>
				<a luResourceCardAction routerLink="new">Nouveau dossier</a>
			</lu-resource-card>
			@for (folder of folders; track folder.id) {
				<app-folder-card [folder]="folder" />
			}
		</lu-resource-card-wrapper>
	`,
})
export class FolderListComponent {}
