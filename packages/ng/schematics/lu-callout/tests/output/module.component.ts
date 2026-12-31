import { Component } from '@angular/core';

@Component({
	selector: 'app-module',
	template: `<lu-callout palette="success">{{ message }}</lu-callout>`,
	standalone: false,
})
export class ModuleComponent {}
