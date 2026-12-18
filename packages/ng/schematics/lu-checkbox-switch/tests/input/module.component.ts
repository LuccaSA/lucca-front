import { Component } from '@angular/core';

@Component({
	selector: 'app-module',
	standalone: false,
	template: `<label class="checkbox"><input class="checkbox-input" type="checkbox" [(ngModel)]="active" /><span class="checkbox-label">Active</span></label>`,
})
export class ModuleComponent {
	active = false;
}
