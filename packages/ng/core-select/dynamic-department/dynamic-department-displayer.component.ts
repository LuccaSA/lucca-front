import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { IntlParamsPipe, intlInputOptions } from '@lucca-front/ng/core';
import { ILuOptionContext, LU_OPTION_CONTEXT } from '@lucca-front/ng/core-select';
import { LU_CORE_SELECT_DYNAMIC_DEPARTMENT_TRANSLATIONS } from './dynamic-department.translate';
import { LuCoreSelectDynamicDepartmentsDirective } from './dynamic-departments.directive';
import { LuDynamicDepartment } from './models';

/** Names what a selected department covers. Set as the select's `valueTpl`: the option rows keep the plain name. */
@Component({
	selector: 'lu-dynamic-department-displayer',
	imports: [AsyncPipe, IntlParamsPipe],
	template: `
		@if (context.option$ | async; as department) {
			@switch (directive.labelOf(department)) {
				@case ('withSubDepartments') {
					<span>{{ intl().withSubDepartments | intlParams: { name: department.name } }}</span>
				}
				@case ('withoutSubDepartments') {
					<span>{{ intl().withoutSubDepartments | intlParams: { name: department.name } }}</span>
				}
				@default {
					<span>{{ department.name }}</span>
				}
			}
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LuDynamicDepartmentDisplayerComponent {
	protected readonly context = inject<ILuOptionContext<LuDynamicDepartment>>(LU_OPTION_CONTEXT);
	protected readonly directive = inject(LuCoreSelectDynamicDepartmentsDirective);

	readonly intl = input(...intlInputOptions(LU_CORE_SELECT_DYNAMIC_DEPARTMENT_TRANSLATIONS));
}
