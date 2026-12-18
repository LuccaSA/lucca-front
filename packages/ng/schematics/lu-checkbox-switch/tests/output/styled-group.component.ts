import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { SwitchInputComponent, CheckboxInputComponent } from '@lucca-front/ng/forms';

@Component({
	selector: 'app-styled-group',
	imports: [FormsModule, FormFieldComponent, CheckboxInputComponent, SwitchInputComponent],
	templateUrl: './styled-group.component.html',
	styleUrl: './styled-group.component.scss',
})
export class StyledGroupComponent {}
