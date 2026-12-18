import { InjectionToken } from '@angular/core';
import { LuTranslation } from '@lucca-front/ng/core';
import { Translations } from './translations';

export const LU_DATE2_TRANSLATIONS = new InjectionToken('LuDate2Translations', {
	factory: () => luDate2Translations,
});

export interface Date2Translate {
	from: string;
	to: string;
	fromDate: string;
	untilDate: string;
	directionKeysTip: string;
	pickDate: string;
	previous: string;
	next: string;
	clear: string;
	weekNumber: string;
	weekPrefix: string;
	startDate: string;
	endDate: string;
}

export const luDate2Translations: LuTranslation<Date2Translate> = Translations;
