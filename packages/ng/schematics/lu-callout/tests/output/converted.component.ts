import { NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { CalloutActionsComponent, CalloutComponent } from '@lucca-front/ng/callout';

@Component({
	selector: 'app-converted',
	templateUrl: './converted.component.html',
	imports: [NgIf, ButtonComponent, CalloutComponent, CalloutActionsComponent],
})
export class ConvertedComponent {}
