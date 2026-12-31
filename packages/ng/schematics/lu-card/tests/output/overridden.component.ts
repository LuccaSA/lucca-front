import { Component } from '@angular/core';
import { CardActionDirective, CardComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-overridden',
	templateUrl: './overridden.component.html',
	styleUrl: './overridden.component.scss',
	imports: [CardComponent, CardActionDirective],
})
export class OverriddenComponent {}
