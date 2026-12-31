import { Component, NgModule } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { LuApiFeederComponent, LuApiPagedSearcherComponent, LuApiSearcherComponent, LuApiPagerComponent, LuApiSelectInputComponent } from '@lucca-front/ng/api';
import { LuDateAdapterPipe } from '@lucca-front/ng/date';
import { LuDropdownPanelComponent, LuDropdownItemDirective, LuDropdownTriggerDirective } from '@lucca-front/ng/dropdown';
import { LuOptionItemComponent, LuOptionPickerComponent, LuForOptionsDirective, LuOptionSelectAllComponent, LuOptionPlaceholderComponent } from '@lucca-front/ng/option';
import { LuTooltipTriggerDirective, LuTooltipPanelComponent } from '@lucca-front/ng/tooltip';

const shared = [RouterModule];

@Component({
	selector: 'my-inline',
	imports: [...shared, RouterModule.forChild([]), LuTooltipTriggerDirective, LuDropdownPanelComponent, LuDropdownItemDirective, LuDropdownTriggerDirective, LuDateAdapterPipe],
	template: `<button luTooltip="Hint" [luDropdown]="menu">Open</button>
		<lu-dropdown #menu><button luDropdownItem>{{ today | luDate }}</button></lu-dropdown>`,
})
export class InlineComponent {}

@Component({
	selector: 'my-template-url',
	imports: [LuOptionItemComponent, LuOptionPickerComponent, LuForOptionsDirective, LuOptionSelectAllComponent, LuOptionPlaceholderComponent],
	templateUrl: './multi.html',
})
export class TemplateUrlComponent {}

@NgModule({
	imports: [LuApiFeederComponent, LuApiPagedSearcherComponent, LuApiSearcherComponent, LuApiPagerComponent, LuApiSelectInputComponent],
	exports: [LuApiFeederComponent, LuApiPagedSearcherComponent, LuApiSearcherComponent, LuApiPagerComponent, LuApiSelectInputComponent, LuDropdownTriggerDirective, LuDropdownPanelComponent, LuDropdownItemDirective],
})
export class SharedModule {}

TestBed.configureTestingModule({ imports: [LuTooltipTriggerDirective, LuTooltipPanelComponent] });
