import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { CheckboxInputComponent } from '@lucca-front/ng/forms';

@Component({
	selector: 'app-label',
	imports: [FormsModule, FormFieldComponent, CheckboxInputComponent],
	templateUrl: './label.component.html',
})
export class LabelComponent {}
