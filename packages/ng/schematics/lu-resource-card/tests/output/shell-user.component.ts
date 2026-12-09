import { Component } from '@angular/core';
import { CardActionDirective, CardComponent } from '@lucca-front/ng/card';
import { CardShellComponent } from './card-shell.component';

@Component({
	selector: 'app-shell-user',
	imports: [CardShellComponent, CardComponent, CardActionDirective],
	template: `
		<app-card-shell>
			<lu-card>
				<a luCardAction routerLink="trainings">Formations</a>
			</lu-card>
		</app-card-shell>
	`,
})
export class ShellUserComponent {}
