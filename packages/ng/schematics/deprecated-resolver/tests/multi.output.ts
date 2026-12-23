import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LuApiFeederComponent, LuApiPagedSearcherComponent, LuApiSearcherComponent, LuApiPagerComponent, LuApiSelectInputComponent } from '@lucca-front/ng/api';
import { LuDropdownTriggerDirective, LuDropdownPanelComponent, LuDropdownItemDirective } from '@lucca-front/ng/dropdown';
import { LuTooltipTriggerDirective, LuTooltipPanelComponent } from '@lucca-front/ng/tooltip';

@Component({
	selector: 'my-multi',
	imports: [LuTooltipTriggerDirective, LuTooltipPanelComponent, LuDropdownTriggerDirective, LuDropdownPanelComponent, LuDropdownItemDirective, LuApiFeederComponent, LuApiPagedSearcherComponent, LuApiSearcherComponent, LuApiPagerComponent, LuApiSelectInputComponent],
	template: '',
})
export class MultiComponent {}

TestBed.configureTestingModule({ imports: [LuDropdownTriggerDirective, LuDropdownPanelComponent, LuDropdownItemDirective] });
