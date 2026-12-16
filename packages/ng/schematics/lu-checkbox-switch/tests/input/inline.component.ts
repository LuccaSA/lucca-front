import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TextInputComponent } from '@lucca-front/ng/forms';

@Component({
	selector: 'app-inline',
	imports: [FormsModule, TextInputComponent],
	template: `
		<label class="switch">
			<input class="switch-input" type="checkbox" [(ngModel)]="active" />
			<span class="switch-label">Active</span>
		</label>
	`,
})
export class InlineComponent {
	active = false;
}
