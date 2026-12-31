import { InjectionToken } from '@angular/core';
import { LuTranslation } from '@lucca-front/ng/core';
import { Translations } from './translations';

export const LU_CORE_SELECT_DYNAMIC_DEPARTMENT_TRANSLATIONS = new InjectionToken('LuCoreSelectDynamicDepartmentTranslations', {
	factory: () => luCoreSelectDynamicDepartmentTranslations,
});

export interface LuCoreSelectDynamicDepartmentTranslations {
	/** Label of a department selected with its sub-departments. */
	withSubDepartments: string;
	/** Label of a department selected without the sub-departments it has. */
	withoutSubDepartments: string;
	/** Action of a department row: select it without its sub-departments. */
	onlyDepartment: string;
	/** Action of a department row: select its sub-departments without it. */
	onlySubDepartments: string;
}

export const luCoreSelectDynamicDepartmentTranslations: LuTranslation<LuCoreSelectDynamicDepartmentTranslations> = Translations;
