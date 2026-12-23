import { Component } from '@angular/core';
import { LinkComponent } from '@lucca-front/ng/link';

@Component({
	selector: 'app-overridden',
	templateUrl: './overridden.component.html',
	styleUrl: './overridden.component.scss',
	imports: [LinkComponent],
})
export class OverriddenComponent {}
