import { Component } from '@angular/core';
import { IconComponent } from '@lucca-front/ng/icon';
import { CalloutComponent } from '@lucca-front/ng/callout';

@Component({
	selector: 'app-loose',
	templateUrl: './loose.component.html',
	imports: [IconComponent, CalloutComponent],
})
export class LooseComponent {}
