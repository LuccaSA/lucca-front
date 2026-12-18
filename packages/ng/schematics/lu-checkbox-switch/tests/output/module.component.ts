import { Component } from '@angular/core';

@Component({
	selector: 'app-module',
	standalone: false,
	template: `<lu-form-field label="Active">
	<lu-checkbox-input [(ngModel)]="active" />
</lu-form-field>`,
})
export class ModuleComponent {
	active = false;
}
