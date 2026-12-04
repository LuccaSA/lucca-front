import { InjectionToken } from '@angular/core';
import { LuTranslation } from '@lucca-front/ng/core';
import { Translations } from './translations';

export const LU_CORE_SELECT_LEGAL_ENTITIES_TRANSLATIONS = new InjectionToken('LuCoreSelectLegalEntitiesTranslations', {
	factory: () => luCoreSelectLegalEntitiesTranslations,
});

export interface LuCoreSelectLegalEntitiesTranslations {
	includeArchivedLegalEntities: string;
}

export const luCoreSelectLegalEntitiesTranslations: LuTranslation<LuCoreSelectLegalEntitiesTranslations> = Translations;
