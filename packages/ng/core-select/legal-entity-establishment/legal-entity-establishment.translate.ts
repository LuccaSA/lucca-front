import { InjectionToken } from '@angular/core';
import { LuTranslation } from '@lucca-front/ng/core';
import { Translations } from './translations';

export const LU_CORE_SELECT_LEGAL_ENTITY_ESTABLISHMENT_TRANSLATIONS = new InjectionToken('LuCoreSelectLegalEntityEstablishmentTranslations', {
	factory: () => luCoreSelectLegalEntityEstablishmentTranslations,
});

export interface LuCoreSelectLegalEntityEstablishmentTranslations {
	/** Read out before the name of a selected legal entity, the icon that marks it being decorative. */
	legalEntity: string;
}

export const luCoreSelectLegalEntityEstablishmentTranslations: LuTranslation<LuCoreSelectLegalEntityEstablishmentTranslations> = Translations;
