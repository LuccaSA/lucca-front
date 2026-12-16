import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
	selector: 'app-inline-id',
	imports: [FormsModule],
	template: `
		<label class="checkbox">
			<input class="checkbox-input" type="checkbox" id="from-code" [(ngModel)]="a" />
			<span class="checkbox-label">Used by the class</span>
		</label>
		<label class="checkbox">
			<input class="checkbox-input" type="checkbox" id="unused" [(ngModel)]="b" />
			<span class="checkbox-label">Unused id</span>
		</label>
	`,
})
export class InlineIdComponent {
	focus() {
		document.getElementById('from-code')?.focus();
	}
}
