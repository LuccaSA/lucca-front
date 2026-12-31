import { Component } from '@angular/core';

@Component({
	selector: 'app-module',
	template: `<div class="callout palette-success">{{ message }}</div>`,
	standalone: false,
})
export class ModuleComponent {}
