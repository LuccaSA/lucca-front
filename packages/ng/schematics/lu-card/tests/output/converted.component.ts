import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '@lucca-front/ng/icon';
import { CardActionDirective, CardComponent, CardWrapperComponent } from '@lucca-front/ng/card';

@Component({
	selector: 'app-converted',
	templateUrl: './converted.component.html',
	imports: [RouterLink, IconComponent, CardWrapperComponent, CardComponent, CardActionDirective],
})
export class ConvertedComponent {}
