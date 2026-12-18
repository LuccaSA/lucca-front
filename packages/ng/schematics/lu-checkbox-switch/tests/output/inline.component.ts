import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SwitchInputComponent, TextInputComponent } from '@lucca-front/ng/forms';
import { FormFieldComponent } from '@lucca-front/ng/form-field';

@Component({
	selector: 'app-inline',
	imports: [FormsModule, TextInputComponent, FormFieldComponent, SwitchInputComponent],
	template: `
		<lu-form-field label="Active">
			<lu-switch-input [(ngModel)]="active" />
		</lu-form-field>
	`,
})
export class InlineComponent {
	active = false;
}
