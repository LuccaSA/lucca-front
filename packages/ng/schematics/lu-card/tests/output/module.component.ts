import { Component } from '@angular/core';

@Component({
	selector: 'app-module',
	template: `<lu-card><a href="/home" luCardAction>Home</a></lu-card>`,
	standalone: false,
})
export class ModuleComponent {}
