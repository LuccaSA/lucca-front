import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { CheckboxInputComponent } from '@lucca-front/ng/forms';

@Component({
	selector: 'app-inline-id',
	imports: [FormsModule, FormFieldComponent, CheckboxInputComponent],
	template: `
		<label class="checkbox">
			<input class="checkbox-input" type="checkbox" id="from-code" [(ngModel)]="a" />
			<span class="checkbox-label">Used by the class</span>
		</label>
		<lu-form-field label="Unused id">
			<lu-checkbox-input [(ngModel)]="b" />
		</lu-form-field>
	`,
})
export class InlineIdComponent {
	focus() {
		document.getElementById('from-code')?.focus();
	}
}
