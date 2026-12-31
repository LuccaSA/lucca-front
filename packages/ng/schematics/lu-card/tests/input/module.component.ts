import { Component } from '@angular/core';

@Component({
	selector: 'app-module',
	template: `<lu-resource-card><a href="/home" luResourceCardAction>Home</a></lu-resource-card>`,
	standalone: false,
})
export class ModuleComponent {}
