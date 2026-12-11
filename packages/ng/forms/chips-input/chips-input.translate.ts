import { InjectionToken } from '@angular/core';
import { LuTranslation } from '@lucca-front/ng/core';
import { Translations } from './translations';

export const LU_CHIPS_INPUT_TRANSLATIONS = new InjectionToken('LuChipsInputTranslations', {
	factory: () => luChipsInputTranslations,
});

export interface LuChipsInputLabel {
	deleteChip: string;
	chipSelected: string;
	chipDeleted: string;
}

export const luChipsInputTranslations: LuTranslation<LuChipsInputLabel> = Translations;
