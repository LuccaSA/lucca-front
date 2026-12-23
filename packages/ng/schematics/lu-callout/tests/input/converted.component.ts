import { NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { IconComponent } from '@lucca-front/ng/icon';

@Component({
	selector: 'app-converted',
	templateUrl: './converted.component.html',
	imports: [NgIf, ButtonComponent, IconComponent],
})
export class ConvertedComponent {}
