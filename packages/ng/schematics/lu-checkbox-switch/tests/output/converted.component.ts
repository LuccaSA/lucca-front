import { Component } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { SwitchInputComponent, CheckboxInputComponent } from '@lucca-front/ng/forms';

@Component({
	selector: 'app-converted',
	imports: [FormsModule, ReactiveFormsModule, FormFieldComponent, CheckboxInputComponent, SwitchInputComponent],
	templateUrl: './converted.component.html',
})
export class ConvertedComponent {}
