import { Component } from '@angular/core';
import { CardActionDirective, CardComponent, CardWrapperComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-template-url',
	imports: [CardWrapperComponent, CardComponent, CardActionDirective],
	templateUrl: './template-url.component.html',
})
export class TemplateUrlComponent {}
