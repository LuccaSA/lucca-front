import { Component } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

@Component({
	selector: 'app-not-converted',
	imports: [FormsModule, ReactiveFormsModule],
	templateUrl: './not-converted.component.html',
})
export class NotConvertedComponent {
	focusField() {
		document.getElementById('from-code')?.focus();
	}
}
