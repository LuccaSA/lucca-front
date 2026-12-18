import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { CheckboxInputComponent, SwitchInputComponent } from '@lucca-front/ng/forms';

@Component({
	selector: 'app-shared-first',
	imports: [FormsModule, FormFieldComponent, SwitchInputComponent, CheckboxInputComponent],
	templateUrl: './shared.component.html',
})
export class SharedFirstComponent {}
