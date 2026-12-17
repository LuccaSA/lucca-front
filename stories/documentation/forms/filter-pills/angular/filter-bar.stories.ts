import { provideHttpClient } from '@angular/common/http';
import { LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonComponent } from '@lucca-front/ng/button';
import { LuCoreSelectApiV4Directive } from '@lucca-front/ng/core-select/api';
import { LuCoreSelectDepartmentsDirective } from '@lucca-front/ng/core-select/department';
import { DateInputComponent, DateRangeInputComponent } from '@lucca-front/ng/date2';
import { DividerComponent } from '@lucca-front/ng/divider';
import { DropdownActionComponent, DropdownItemComponent, DropdownMenuComponent, LuDropdownTriggerDirective } from '@lucca-front/ng/dropdown';
import {
	FilterBarComponent,
	FilterPillAddonAfterDirective,
	FilterPillAddonBeforeDirective,
	FilterPillComponent,
	FilterViewSelectorComponent,
	luFilterPillsTranslations,
} from '@lucca-front/ng/filter-pills';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { CheckboxInputComponent, TextInputComponent } from '@lucca-front/ng/forms';
import { LuMultiSelectInputComponent } from '@lucca-front/ng/multi-select';
import { SegmentedControlComponent, SegmentedControlFilterComponent } from '@lucca-front/ng/segmented-control';
import { SegmentedControlTabsComponent, SegmentedControlTabsPanelComponent } from '@lucca-front/ng/segmented-control-tabs';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { LuTooltipTriggerDirective } from '@lucca-front/ng/tooltip';
import { IconComponent } from '@lucca/prisme/icon';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { intlArgType } from '@/helpers/stories';

const meta = {
	title: 'Documentation/Forms/FiltersPills/FilterBar/Angular/Basic',
	decorators: [
		moduleMetadata({
			imports: [
				FilterBarComponent,
				FilterPillComponent,
				FilterViewSelectorComponent,
				CheckboxInputComponent,
				FormsModule,
				DateRangeInputComponent,
				DateInputComponent,
				ButtonComponent,
				LuSimpleSelectInputComponent,
				FilterPillAddonAfterDirective,
				FilterPillAddonBeforeDirective,
				FormFieldComponent,
				TextInputComponent,
				LuCoreSelectApiV4Directive,
				LuCoreSelectDepartmentsDirective,
				LuMultiSelectInputComponent,
				DividerComponent,
				SegmentedControlComponent,
				SegmentedControlFilterComponent,
				SegmentedControlTabsComponent,
				SegmentedControlTabsPanelComponent,
				IconComponent,
				DropdownMenuComponent,
				DropdownItemComponent,
				DropdownActionComponent,
				LuDropdownTriggerDirective,
				LuTooltipTriggerDirective,
			],
		}),
		applicationConfig({ providers: [provideHttpClient(), { provide: LOCALE_ID, useValue: 'fr-FR' }] }),
	],
	parameters: {
		controls: {
			sort: 'none',
		},
	},
	argTypes: {
		views: {
			description: '[Story] Affiche les vues via SegmentedControl.',
			control: {
				type: 'boolean',
			},
			table: { category: 'story' },
		},
		saveView: {
			name: '↳ saveView',
			description: '[Story] Ajoute une vue personnalisée ainsi qu’un dropdown pour enregistrer la vue.',
			control: {
				type: 'boolean',
			},
			if: { arg: 'views', truthy: true },
			table: { category: 'story' },
		},
		filterViewSelector: {
			name: '↳ filterViewSelector',
			description: '[Story] Sélection de vue en dropdown, pour beaucoup de vues. <code>isViewEditable</code> indique les vues modifiables.',
			control: {
				type: 'boolean',
			},
			if: { arg: 'views', truthy: true },
			table: { category: 'story' },
		},
		renameView: {
			description: 'Événement déclenché lorsque l’utilisateur demande à renommer une vue.',
			action: 'renameView',
			control: false,
			if: { arg: 'filterViewSelector', truthy: true },
			table: { category: 'outputs (filter-view-selector)', type: { summary: 'T' } },
		},
		deleteView: {
			description: 'Événement déclenché lorsque l’utilisateur demande à supprimer une vue.',
			action: 'deleteView',
			control: false,
			if: { arg: 'filterViewSelector', truthy: true },
			table: { category: 'outputs (filter-view-selector)', type: { summary: 'T' } },
		},
		optionalFilter: {
			description: '[Story] Ajoute une FilterPill optionnelle. Celle-ci déclenche automatiquement l’apparition du bouton d’ajout de filtres.',
			control: {
				type: 'boolean',
			},
			table: { category: 'story' },
		},
		optional: {
			name: '↳ optional',
			description: 'Rend le filtre disponible via le bouton d’ajout de filtre, masqué par défaut. Le filtre doit alors avoir un <code>name</code>.',
			control: false,
			if: { arg: 'optionalFilter', truthy: true },
			table: { category: 'inputs (filter-pill)' },
		},
		name: {
			name: '↳ name',
			description: 'Relie un filtre optionnel à son entrée dans la liste des filtres disponibles.',
			control: false,
			if: { arg: 'optionalFilter', truthy: true },
			table: { category: 'inputs (filter-pill)' },
		},
		displayed: {
			name: '↳ displayed',
			description: 'Indique si un filtre optionnel est affiché. Two-way.',
			control: false,
			if: { arg: 'optionalFilter', truthy: true },
			table: { category: 'models (filter-pill)', type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
		},
		groupedOptionalFilters: {
			name: '↳ groupedOptionalFilters',
			description: 'Ajoute des FilterPills optionnelles, groupées par leur input `grouping`. Une pill sans `grouping` reste hors groupe.',
			control: {
				type: 'boolean',
			},
			if: { arg: 'optionalFilter', truthy: true },
			table: { category: 'inputs' },
		},
		actionButton: {
			description: '[Story] Affiche un bouton d’action associé à la FilterBar.',
			control: {
				type: 'boolean',
			},
			table: { category: 'story' },
		},
		manualApply: {
			description: 'À activer quand les résultats ne changent qu’après une action explicite : les lecteurs d’écran ne l’annoncent plus.',
			control: {
				type: 'boolean',
			},
			table: { category: 'inputs' },
		},
		resultsCount: {
			description: 'Nombre de résultats affiché en fin de FilterBar, annoncé aux technologies d’assistance s’il change. `null` le masque.',
			control: {
				type: 'number',
				min: 0,
			},
			table: { category: 'inputs' },
		},
		intl: intlArgType(luFilterPillsTranslations, 'LuFilterPillsLabel'),
	},
	render: (args) => {
		const actionButton = args['actionButton'] ? `<button type="submit" size="S" luButton="outlined">Exporter</button>` : '';
		const applyFiltersButton = args['manualApply'] ? `<button type="submit" size="S" luButton="ghost" palette="product">Appliquer les filtres</button>` : '';
		const periodFilter = args['optionalFilter']
			? `<lu-filter-pill label="Période" optional name="period"${args['groupedOptionalFilters'] ? ' grouping="Dates"' : ''}>
		<lu-date-range-input [(ngModel)]="examplePeriod" />
	</lu-filter-pill>`
			: '';
		const groupedFilters =
			args['optionalFilter'] && args['groupedOptionalFilters']
				? `<lu-filter-pill label="Date d’entrée" optional name="hireDate" grouping="Dates">
		<lu-date-input [(ngModel)]="exampleHireDate" />
	</lu-filter-pill>
	<lu-filter-pill label="Départements" optional name="optionalDepartments" grouping="Organisation">
		<lu-multi-select [ngModel]="[]" departments [filterPillLabelPluralFn]="departmentsPluralFn" />
	</lu-filter-pill>
	<lu-filter-pill label="Établissement" optional name="optionalEstablishment" grouping="Organisation">
		<lu-simple-select [ngModel]="null" apiV4="/organization/structure/api/establishments" />
	</lu-filter-pill>
	<lu-filter-pill label="Collaborateurs partis" optional name="formerEmployees" grouping="Organisation">
		<lu-checkbox-input [ngModel]="false" />
	</lu-filter-pill>`
				: '';
		const filterViewSelectorEnabled = args['views'] && args['filterViewSelector'];
		const saveViewEnabled = args['views'] && args['saveView'];
		const saveViewTab =
			saveViewEnabled && !filterViewSelectorEnabled
				? `<ng-template #label4>
			Produit
			<button type="button" size="XS" luButton="ghost" aria-expanded="false" disclosure [luDropdown]="optionsDropdown">
				<lu-icon alt="Options" icon="menuDots" />
			</button>
			<ng-template #optionsDropdown>
				<lu-dropdown-menu>
					<lu-dropdown-item>
						<button lu-dropdown-action type="button">
							<lu-icon icon="edit" />
							Modifier le nom
						</button>
					</lu-dropdown-item>
					<lu-dropdown-item>
						<button lu-dropdown-action type="button" critical>
							<lu-icon icon="trash" />
							Supprimer
						</button>
					</lu-dropdown-item>
				</lu-dropdown-menu>
			</ng-template>
		</ng-template>
		<lu-segmented-control-filter [label]="label4" value="4" />`
				: '';
		const saveViewButton = saveViewEnabled
			? `<button type="button" size="S" luButton="outlined" palette="product" disclosure aria-expanded="false" [luDropdown]="saveDropdown">
			Enregistrer la vue
			<lu-icon icon="arrowChevronBottom" />
		</button>`
			: '';
		const saveViewDropdownTemplate = saveViewEnabled
			? `<ng-template #saveDropdown>
	<lu-dropdown-menu>
		<lu-dropdown-item>
			<button lu-dropdown-action type="button">
				<lu-icon icon="save" />
				Enregistrer les modifications
			</button>
		</lu-dropdown-item>
		<lu-dropdown-item>
			<button lu-dropdown-action type="button" aria-disabled="true" class="is-disabled" luTooltip="Supprimer des vues pour en créer des nouvelles">
				<lu-icon icon="mathsPlus" />
				Enregistrer en tant que nouvelle vue
			</button>
		</lu-dropdown-item>
	</lu-dropdown-menu>
</ng-template>`
			: '';
		const views = args['views']
			? filterViewSelectorEnabled
				? `<lu-filter-view-selector
			*luFilterPillAddonBefore
			[views]="filterViews"
			[isViewEditable]="isCustomView"
			[(selectedView)]="selectedFilterView"
			(renameView)="renameView($event)"
			(deleteView)="deleteView($event)"
		/>`
				: `<lu-segmented-control *luFilterPillAddonBefore [(ngModel)]="example">
		<lu-segmented-control-filter label="Tous" [numericBadge]="12" value="0" />
		<lu-segmented-control-filter label="Approuvés" [numericBadge]="3" value="2" />
		${saveViewTab}
	</lu-segmented-control>`
			: '';
		const addonAfter =
			saveViewButton || actionButton
				? `<ng-container *luFilterPillAddonAfter>
		${saveViewButton}
		${actionButton}
	</ng-container>`
				: '';
		const resultsCount = args['resultsCount'] != null ? ` [resultsCount]="${args['resultsCount']}"` : '';
		const filterViews = [
			{ id: 1, name: 'Tous' },
			{ id: 2, name: 'Approuvés' },
			{ id: 3, name: 'Produit' },
		];
		return {
			props: {
				example1: null,
				examplePeriod: null,
				departmentsPluralFn: (count: number) => `${count} départements`,
				exampleHireDate: null,
				filterViews,
				// Reference the actual array element so it matches (the selector compares views by reference).
				selectedFilterView: filterViews[0],
				// Only the custom view can be renamed or deleted, like the SegmentedControl variant.
				isCustomView: (view: (typeof filterViews)[number]) => view.id === 3,
				renameView: (view: (typeof filterViews)[number]) => args['renameView']?.(view),
				deleteView: (view: (typeof filterViews)[number]) => args['deleteView']?.(view),
			},
			template: `<lu-filter-bar${args['manualApply'] ? ' manualApply' : ''}${resultsCount}>
	${views}
	<lu-filter-pill label="Inclure les collaborateurs partis" name="includeFormerEmployees">
		<lu-checkbox-input [ngModel]="false" />
	</lu-filter-pill>
	<lu-filter-pill label="Établissement" name="establishment">
		<lu-simple-select [ngModel]="null" apiV4="/organization/structure/api/establishments" />
	</lu-filter-pill>
	<lu-filter-pill label="Départements" name="departments">
		<lu-multi-select [ngModel]="[]" departments [filterPillLabelPluralFn]="departmentsPluralFn" />
	</lu-filter-pill>
	<lu-filter-pill label="Date de début" name="startingDate">
		<lu-date-input [(ngModel)]="example1" />
	</lu-filter-pill>
	${periodFilter}
	${groupedFilters}
	<lu-form-field label="Test" hiddenLabel>
		<lu-text-input [ngModel]="example2" [ngModelOptions]="{ standalone: true }" hasSearchIcon hasClearer />
	</lu-form-field>
	${applyFiltersButton}
	${addonAfter}
</lu-filter-bar>
${saveViewDropdownTemplate}`,
		};
	},
} as Meta;

export default meta;

export const Basic: StoryObj<FilterBarComponent & { views: boolean; saveView: boolean; filterViewSelector: boolean; optionalFilter: boolean; groupedOptionalFilters: boolean; actionButton: boolean }> =
	{
		args: {
			views: false,
			saveView: false,
			filterViewSelector: false,
			optionalFilter: false,
			groupedOptionalFilters: false,
			actionButton: false,
			manualApply: false,
			resultsCount: null,
		},
	};
