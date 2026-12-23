import { Component, NgModule } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { LuApiModule, LuApiSelectModule } from '@lucca-front/ng/api';
import { LuDateModule } from '@lucca-front/ng/date';
import { LuDropdownModule, LuDropdownTriggerModule } from '@lucca-front/ng/dropdown';
import { LuOptionModule } from '@lucca-front/ng/option';
import { LuTooltipModule } from '@lucca-front/ng/tooltip';

const shared = [RouterModule];

@Component({
	selector: 'my-inline',
	imports: [...shared, RouterModule.forChild([]), LuTooltipModule, LuDropdownModule, LuDropdownTriggerModule, LuDateModule],
	template: `<button luTooltip="Hint" [luDropdown]="menu">Open</button>
		<lu-dropdown #menu><button luDropdownItem>{{ today | luDate }}</button></lu-dropdown>`,
})
export class InlineComponent {}

@Component({
	selector: 'my-template-url',
	imports: [LuOptionModule],
	templateUrl: './multi.html',
})
export class TemplateUrlComponent {}

@NgModule({
	imports: [LuApiModule, LuApiModule, LuApiModule],
	exports: [LuApiSelectModule, LuDropdownModule],
})
export class SharedModule {}

TestBed.configureTestingModule({ imports: [LuTooltipModule] });
