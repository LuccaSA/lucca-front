import { Component } from '@angular/core';
import { NoValueComponent } from '@lucca-front/ng/no-value';

@Component({
	selector: 'app-shared-template-second',
	imports: [NoValueComponent],
	templateUrl: './shared-template.component.html',
})
export class SharedTemplateSecondComponent {}
