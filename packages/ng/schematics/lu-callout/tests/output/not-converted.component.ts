import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { IconComponent } from '@lucca-front/ng/icon';

@Component({
	selector: 'app-not-converted',
	templateUrl: './not-converted.component.html',
	imports: [NgClass, IconComponent],
})
export class NotConvertedComponent {}
