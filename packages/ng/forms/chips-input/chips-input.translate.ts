import { InjectionToken } from '@angular/core';
import { LuTranslation } from '@lucca-front/ng/core';
import { Translations } from './translations';

export const LU_CHIPS_INPUT_TRANSLATIONS = new InjectionToken('LuChipsInputTranslations', {
	factory: () => luChipsInputTranslations,
});

export interface LuChipsInputLabel {
	deleteChip: string;
	deleteInvalidChip: string;
	chipDeleted: string;
	chipsDeleted: string;
	chipAlreadyAdded: string;
	chipsAlreadyAdded: string;
	chipAdded: string;
	chipAddedInvalid: string;
	chipsAdded: string;
	chipsAddedInvalid: string;
}

export const luChipsInputTranslations: LuTranslation<LuChipsInputLabel> = Translations;
