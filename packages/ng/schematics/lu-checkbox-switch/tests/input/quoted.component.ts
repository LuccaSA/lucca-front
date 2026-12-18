import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
	selector: 'app-quoted',
	imports: [FormsModule],
	template: '<label class="checkbox"><input class="checkbox-input" type="checkbox" [(ngModel)]="a" /><span class="checkbox-label">Quoted</span></label>',
})
export class QuotedComponent {}
