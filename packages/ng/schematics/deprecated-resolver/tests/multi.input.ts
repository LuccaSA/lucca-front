import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LuApiModule, LuApiSelectModule } from '@lucca-front/ng/api';
import { LuDropdownModule } from '@lucca-front/ng/dropdown';
import { LuTooltipModule, LuTooltipPanelComponent } from '@lucca-front/ng/tooltip';

@Component({
	selector: 'my-multi',
	imports: [LuTooltipModule, LuTooltipPanelComponent, LuDropdownModule, LuApiModule, LuApiSelectModule],
	template: '',
})
export class MultiComponent {}

TestBed.configureTestingModule({ imports: [LuDropdownModule] });
