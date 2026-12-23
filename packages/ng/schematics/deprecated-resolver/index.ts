import type { Rule } from '@angular-devkit/schematics';
import { currentSchematicContext, DeprecatedMapper, DeprecatedReportEntry, SchematicContextOpts } from '../lib';

// Nx need to see "@angular-devkit/schematics" in order to run this migration correctly (see https://github.com/nrwl/nx/blob/d9fed4b832bf01d1b9a44ae9e486a5e5cd2d2253/packages/nx/src/command-line/migrate/migrate.ts#L1729-L1738)
// eslint-disable-next-line @typescript-eslint/no-require-imports
require('@angular-devkit/schematics');

export const REPORT_PATH = 'deprecated-resolver-migration-report.md';

const simpleSelect = 'use lu-simple-select or lu-multi-select';

export default (options: SchematicContextOpts): Rule => {
	return async (tree, context) => {
		await currentSchematicContext.init(context, options);

		const mapper = new DeprecatedMapper(tree, {
			modules: {
				// LuDateModule
				LuDatePickerModule: 'LuDatePickerComponent',
				LuDateSelectInputModule: 'LuDateSelectInputComponent',
				LuDateAdapterModule: 'LuDateAdapterPipe',
				// LuApiModule
				LuApiSelectInputModule: 'LuApiSelectInputComponent',
				// LuDropdownModule
				LuDropdownPanelModule: 'LuDropdownPanelComponent',
				LuDropdownItemModule: 'LuDropdownItemDirective',
				LuDropdownTriggerModule: 'LuDropdownTriggerDirective',
				// LuDepartmentModule
				LuDepartmentSelectInputModule: 'LuDepartmentSelectInputComponent',
				// LuEstablishmentModule
				LuEstablishmentSelectInputModule: 'LuEstablishmentSelectInputComponent',
				// LuUserModule
				LuUserSelectInputModule: 'LuUserSelectInputComponent',
				LuUserDisplayModule: 'LuUserDisplayPipe',
				LuUserPictureModule: 'LuUserPictureComponent',
				LuUserTileModule: 'LuUserTileComponent',
				LuUserMeOptionModule: 'LuUserMeOptionDirective',
				LuUserSearcherModule: 'LuUserPagedSearcherComponent',
				// LuOptionModule
				LuOptionItemModule: 'LuOptionItemComponent',
				LuOptionFeederModule: 'LuOptionFeederComponent',
				LuOptionPagerModule: 'LuOptionPagerComponent',
				LuOptionSearcherModule: 'LuOptionSearcherComponent',
				LuOptionSelectAllModule: 'LuOptionSelectAllComponent',
				LuForOptionsModule: 'LuForOptionsDirective',
				// LuTreeOptionModule
				LuTreeOptionItemModule: 'LuTreeOptionItemComponent',
				LuTreeOptionFeederModule: 'LuTreeOptionFeederComponent',
				LuForTreeOptionsModule: 'LuForTreeOptionsDirective',
				LuTreeOptionSearcherModule: 'LuTreeOptionSearcherComponent',
				// LuPopoverModule
				LuPopoverPanelModule: 'LuPopoverPanelComponent',
				// LuTooltipModule
				LuTooltipTriggerModule: 'LuTooltipTriggerDirective',
				// LuInputModule
				LuInputClearerModule: 'LuInputClearerComponent',
				LuInputDisplayerModule: 'LuInputDisplayerDirective',
				// NgModules simples
				LuToastsModule: 'LuToastsComponent',
				LuNumberModule: 'LuNumberPipe',
				LuScrollModule: 'LuScrollDirective',
				LuSafeContentModule: 'LuSafeHtmlPipe',
				// NgModules replaced by several standalone symbols
				LuApiModule: ['LuApiFeederComponent', 'LuApiPagedSearcherComponent', 'LuApiSearcherComponent', 'LuApiPagerComponent', 'LuApiSelectInputComponent'],
				LuApiSelectModule: ['LuApiFeederComponent', 'LuApiPagedSearcherComponent', 'LuApiSearcherComponent', 'LuApiPagerComponent', 'LuApiSelectInputComponent'],
				LuApiSearcherModule: ['LuApiPagedSearcherComponent', 'LuApiSearcherComponent'],
				LuDateModule: ['LuCalendarInputComponent', 'LuDatePickerComponent', 'LuDateInputDirective', 'LuDateAdapterPipe', 'LuDateSelectInputComponent'],
				LuDepartmentModule: ['LuDepartmentFeederComponent', 'LuDepartmentSelectInputComponent'],
				LuDepartmentSelectModule: ['LuDepartmentFeederComponent', 'LuDepartmentSelectInputComponent'],
				LuDropdownModule: ['LuDropdownTriggerDirective', 'LuDropdownPanelComponent', 'LuDropdownItemDirective'],
				LuInputModule: ['LuInputDirective', 'LuInputDisplayerDirective', 'LuInputClearerComponent'],
				LuOptionModule: [
					'LuOptionItemComponent',
					'LuOptionPickerComponent',
					'LuOptionPickerAdvancedComponent',
					'LuOptionPagerComponent',
					'LuOptionFeederComponent',
					'LuOptionSearcherComponent',
					'LuForOptionsDirective',
					'LuForGroupsDirective',
					'LuOptionSelectAllComponent',
					'LuOptionPlaceholderComponent',
				],
				LuOptionPickerModule: ['LuOptionPickerComponent', 'LuOptionPickerAdvancedComponent', 'LuOptionItemComponent'],
				LuTreeOptionModule: [
					'LuTreeOptionItemComponent',
					'LuTreeOptionPickerComponent',
					'LuTreeOptionPickerAdvancedComponent',
					'LuTreeOptionFeederComponent',
					'LuForTreeOptionsDirective',
					'LuTreeOptionPagerComponent',
					'LuTreeOptionSearcherComponent',
					'LuTreeOptionSelectAllComponent',
				],
				LuTreeOptionOperatorModule: ['LuTreeOptionFeederComponent', 'LuForTreeOptionsDirective', 'LuTreeOptionPagerComponent', 'LuTreeOptionSearcherComponent'],
				LuTreeOptionPickerModule: ['LuTreeOptionPickerComponent', 'LuTreeOptionPickerAdvancedComponent'],
				LuPopoverModule: ['LuPopoverPanelComponent', 'LuPopoverTargetDirective', 'LuPopoverTriggerDirective'],
				LuTooltipModule: ['LuTooltipTriggerDirective', 'LuTooltipPanelComponent'],
			},
			reportedModules: {
				LuModalModule: 'provides LuModal: replace it with providers: [provideLuModal(), LuDialogService] where the modal is opened',
				LuPopupModule: 'provides LuPopup: import OverlayModule and provide LuPopup, LU_POPUP_CONFIG and LU_POPUP_REF_FACTORY instead',
				LuSidepanelModule: "provides LuSidepanel: use LuModal with modal.open(component, data, { mode: 'sidepanel' }) instead",
				LuTitleModule: 'provides LuTitleService: use provideLuTitleStrategy() instead',
				LuUserModule: 'also brings LuUserSelectModule and provides LuUserDisplayPipe: import LuUserDisplayPipe, LuUserPictureComponent and LuUserTileComponent, and provide LuUserDisplayPipe, by hand',
				LuSelectModule: simpleSelect,
				LuSelectInputModule: simpleSelect,
				LuUserSelectModule: `${simpleSelect} with luCustomUsers`,
				LuEstablishmentModule: `${simpleSelect} with the establishments directive`,
				LuEstablishmentSelectModule: `${simpleSelect} with the establishments directive`,
			},
			types: {
				ILuTranslation: 'LuTranslation',
				CALLOUT_HX: 'CALLOUT_HEADING_LEVEL',
				CalloutHx: 'CalloutHeadingLevel',
				EMPTY_STATE_HX: 'EMPTY_STATE_HEADING_LEVEL',
				EMPTY_STATE_HX_STYLE: 'EMPTY_STATE_HEADING_STYLE',
			},
			importedTypes: {
				Hx: 'EmptyStateHeadingLevel',
				HxStyle: 'EmptyStateHeadingStyle',
			},
			inputsOutputs: {
				'lu-divider': { withRole: '' },
				'button': { delete: 'critical' },
				'lu-loading': { type: { fullpage: 'fullPage' } },
				'lu-single-file-upload': { illustration: { paper: 'invoice' } },
				'lu-highlight-data': { icon: { 'manifying-glass': 'magnifying-glass' } },
				'lu-callout': { hx: 'headingLevel' },
				'lu-empty-state-page': { hx: 'headingLevel', hxStyle: 'headingStyle' },
				'lu-empty-state-section': { hx: 'headingLevel' },
				'lu-vertical-navigation': { level: 'headingLevel' },
				'lu-fancy-box': { foreground: 'foregroundStartEnd', backgroundLeft: 'backgroundEndStart', backgroundRight: 'backgroundStartEnd' },
				'lu-bubble-illustration': { illustration: { hearth: 'earth', moodShoked: 'moodShocked' } },
				'lu-form-field': { rolePresentationLabel: '' },
			},
		});

		mapper.run();

		if (mapper.entries.length === 0 && mapper.migrated.size === 0) {
			context.logger.info('No deprecated API found.');
			return;
		}

		const report = buildReport(mapper.entries, mapper.migrated);
		if (tree.exists(REPORT_PATH)) {
			tree.overwrite(REPORT_PATH, report);
		} else {
			tree.create(REPORT_PATH, report);
		}

		const files = new Set([...mapper.migrated.values()].flatMap((paths) => [...paths]));
		context.logger.info(`Deprecated APIs migration: ${files.size} files migrated, ${mapper.entries.length} uses left to migrate by hand.\nSee ${REPORT_PATH}.`);
	};
};

function buildReport(entries: DeprecatedReportEntry[], migrated: Map<string, Set<string>>): string {
	const rows = [...entries]
		.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
		// A pipe ends the cell, even inside a code span.
		.map((entry) => `| ${entry.file}:${entry.line} | ${entry.api} | ${entry.reason.replace(/\|/g, '\\|')} |`);

	const done = [...migrated]
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([api, files]) => `- ${api}: ${files.size} ${files.size > 1 ? 'files' : 'file'}`);

	return [
		'# Deprecated APIs migration report',
		'',
		'Generated by `ng g @lucca-front/ng:deprecated-resolver`. Migrate the APIs left untouched, then delete this file.',
		'Line numbers refer to the files before the migration.',
		'',
		...(rows.length > 0 ? ['## Left to migrate by hand', '', '| File:line | API | How to migrate |', '|---|---|---|', ...rows, ''] : []),
		...(done.length > 0 ? ['## Migrated', '', ...done, ''] : []),
	].join('\n');
}
