import { Component } from '@angular/core';
import { NoValueComponent } from '@lucca-front/ng/no-value';

@Component({
	selector: 'app-shared-template-first',
	imports: [NoValueComponent],
	templateUrl: './shared-template.component.html',
})
export class SharedTemplateFirstComponent {}
