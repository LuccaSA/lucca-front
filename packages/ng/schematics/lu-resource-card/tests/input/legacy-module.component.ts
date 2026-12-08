import { Component } from '@angular/core';

@Component({
	selector: 'app-legacy-module',
	standalone: false,
	template: `
		<lu-resource-card>
			<a luResourceCardAction routerLink="archives">Archives</a>
		</lu-resource-card>
	`,
})
export class LegacyModuleComponent {}
