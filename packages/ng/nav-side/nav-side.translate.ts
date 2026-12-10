import { InjectionToken } from '@angular/core';
import { LuTranslation } from '@lucca-front/ng/core';
import { Translations } from './translations';

export const LU_NAV_SIDE_TRANSLATIONS = new InjectionToken<LuTranslation<LuNavSideLabel>>('LuNavSideTranslations', {
	factory: () => luNavSideTranslations,
});

export interface LuNavSideLabel {
	Menu: string;
}

export const luNavSideTranslations: LuTranslation<LuNavSideLabel> = Translations;
