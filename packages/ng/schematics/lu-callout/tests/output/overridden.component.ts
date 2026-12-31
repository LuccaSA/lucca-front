import { Component } from '@angular/core';
import { CalloutComponent } from '@lucca-front/ng/callout';

@Component({
	selector: 'app-overridden',
	templateUrl: './overridden.component.html',
	styleUrl: './overridden.component.scss',
	imports: [CalloutComponent],
})
export class OverriddenComponent {}
