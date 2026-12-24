import { NgModule } from '@angular/core';
import { LuDropdownModule } from '@lucca-front/ng/dropdown';
import { LuModalModule } from '@lucca-front/ng/modal';
import { LuPopoverModule as Popover } from '@lucca-front/ng/popover';
import { LuUserModule } from '@lucca-front/ng/user';
import { LuOptionModule } from './local-option';

const shared = [LuDropdownModule];

@NgModule({
	imports: [...shared, LuModalModule, Popover, LuUserModule, LuOptionModule],
})
export class ReportedModule {}
