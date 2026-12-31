import { InjectionToken } from '@angular/core';
import { LuTranslation } from '@lucca-front/ng/core';
import { Translations } from './translations';

export const LU_TIMELINE_TRANSLATIONS = new InjectionToken('LuTimelineTranslations', {
	factory: () => luTimelineTranslations,
});

export interface LuTimelineLabel {
	past: string;
	future: string;
	automatic: string;
	automaticTodoDate: string;
	automaticDoneDate: string;
	todoAssigneeAndDate: string;
	todoAssignee: string;
	todoDate: string;
	doneAssigneeAndDate: string;
	doneAssignee: string;
	doneDate: string;
	warning: string;
	critical: string;
	criticalDate: string;
	foldedSteps: string;
}

export const luTimelineTranslations: LuTranslation<LuTimelineLabel> = Translations;
