import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { SwitchInputComponent, CheckboxInputComponent } from '@lucca-front/ng/forms';

@Component({
	selector: 'app-styled',
	imports: [FormsModule, FormFieldComponent, CheckboxInputComponent, SwitchInputComponent],
	templateUrl: './styled.component.html',
	styleUrl: './styled.component.scss',
})
export class StyledComponent {}
