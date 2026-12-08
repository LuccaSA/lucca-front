import { Component } from '@angular/core';

@Component({
	selector: 'app-legacy-module',
	standalone: false,
	template: `
		<lu-card>
			<a luCardAction routerLink="archives">Archives</a>
		</lu-card>
	`,
})
export class LegacyModuleComponent {}
