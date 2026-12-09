import { Component } from '@angular/core';
import { ResourceCardComponent, ResourceCardLinkComponent } from '@lucca-front/ng/resource-card';
import { CardShellComponent } from './card-shell.component';

@Component({
	selector: 'app-shell-user',
	imports: [CardShellComponent, ResourceCardComponent, ResourceCardLinkComponent],
	template: `
		<app-card-shell>
			<lu-resource-card>
				<a luResourceCardAction routerLink="trainings">Formations</a>
			</lu-resource-card>
		</app-card-shell>
	`,
})
export class ShellUserComponent {}
