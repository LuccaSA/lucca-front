import { HiddenArgType } from '@/helpers/common-arg-types';
import { getStoryGenerator, intlArgType } from '@/helpers/stories';
import { StoryModelDisplayComponent } from '@/helpers/story-model-display.component';
import { AsyncPipe, I18nPluralPipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { LOCALE_ID } from '@angular/core';
import { LuPluralForms } from '@lucca-front/ng/core';
import { FormsModule } from '@angular/forms';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
	LuCoreSelectPanelHeaderDirective,
	LuCoreSelectTotalCountDirective,
	LuDisabledOptionDirective,
	LuDisplayerDirective,
	LuOptionDirective,
	LuOptionGroupDirective,
	TreeGroupingFn,
	ɵLuOptionOutletDirective,
	luCoreSelectTranslations,
} from '@lucca-front/ng/core-select';
import { LuCoreSelectApiV3Directive, LuCoreSelectApiV4Directive } from '@lucca-front/ng/core-select/api';
import { LuCoreSelectDepartmentsDirective, provideCoreSelectCurrentDepartmentId } from '@lucca-front/ng/core-select/department';
import { LuCoreSelectDynamicDepartmentsDirective, LuDynamicDepartment } from '@lucca-front/ng/core-select/dynamic-department';
import { LuCoreSelectEstablishmentsDirective, provideCoreSelectCurrentEstablishmentId } from '@lucca-front/ng/core-select/establishment';
import { LuCoreSelectJobQualificationsDirective } from '@lucca-front/ng/core-select/job-qualification';
import { LuCoreSelectLegalEntitiesEstablishmentsDirective, LuLegalEntityEstablishmentSelection } from '@lucca-front/ng/core-select/legal-entity-establishment';
import { LuCoreSelectArchivedLegalEntitiesComponent, LuCoreSelectLegalEntitiesDirective } from '@lucca-front/ng/core-select/legal-entities';
import { LuCoreSelectOccupationCategoriesDirective } from '@lucca-front/ng/core-select/occupation-category';
import { LuCoreSelectUsersDirective, provideCoreSelectCurrentUserId } from '@lucca-front/ng/core-select/user';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import {
	LuMultiDisplayerDirective,
	LuMultiSelectContentDisplayerComponent,
	LuMultiSelectCounterDisplayerComponent,
	LuMultiSelectDefaultDisplayerComponent,
	LuMultiSelectDisplayerInputDirective,
	LuMultiSelectInputComponent,
	LuMultiSelection,
	luMultiSelectTranslations,
	LuMultiSelectWithSelectAllDirective,
} from '@lucca-front/ng/multi-select';
import { LuTooltipModule } from '@lucca-front/ng/tooltip';
import { TreeSelectDirective } from '@lucca-front/ng/tree-select';
import { applicationConfig, Meta, moduleMetadata } from '@storybook/angular-vite';
import { interval, map } from 'rxjs';
import { startWith } from 'rxjs/operators';

import { InputAlias, SelectCommonAliasInput } from '../../../helpers/stories';

import { allLegumes, colorNameByColor, coreSelectStory, FilterLegumesPipe, ILegume, LuCoreSelectInputStoryComponent, SortLegumesPipe } from './select.utils';

type LuMultiSelectInputStoryComponent = LuCoreSelectInputStoryComponent & {
	selectedLegumes: ILegume[] | LuMultiSelection<ILegume>;
	legumeSelection?: LuMultiSelection<ILegume>;
	maxValuesShown: number;
	selectedAxisSection: LuMultiSelection<{ id: number; name: string }>;
	selectedEstablishment: LuMultiSelection<{ id: number; name: string }>;
	selectedDepartments: LuMultiSelection<{ id: number; name: string }>;
	selectedDynamicDepartments: LuDynamicDepartment[];
	selectedLegalEntitiesEstablishments: LuLegalEntityEstablishmentSelection;
	selectedLegalEntities: { id: number; name: string }[];
	selectLegume(legume: ILegume, legumes: ILegume[]): ILegume[];
	groupingFn?: TreeGroupingFn<ILegume>;
	legumesPluralFn: (count: number) => LuPluralForms;
	sectionsPluralFn: (count: number) => LuPluralForms;
	establishmentsPluralFn: (count: number) => LuPluralForms;
	usersPluralFn: (count: number) => LuPluralForms;
} & LuMultiSelectInputComponent<ILegume>;

const generateStory = getStoryGenerator<LuMultiSelectInputStoryComponent>({
	decorators: [
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }],
		}),
	],
	...coreSelectStory,
	argTypes: {
		...coreSelectStory.argTypes,
		selectedLegumes: HiddenArgType,
		selectedEstablishment: HiddenArgType,
		selectedDepartments: HiddenArgType,
		selectedDynamicDepartments: HiddenArgType,
		selectedLegalEntities: HiddenArgType,
		selectedLegalEntitiesEstablishments: HiddenArgType,
		keepSearchAfterSelection: {
			control: { type: 'boolean' },
			description: 'Permet de poursuivre la recherche après une sélection',
			table: { category: 'inputs' },
		},
		valuesTpl: HiddenArgType,
		panelHeaderTpl: HiddenArgType,
		optionKey: HiddenArgType,
		maxValuesShown: HiddenArgType,
		selectLegume: HiddenArgType,
		legumesPluralFn: HiddenArgType,
		sectionsPluralFn: HiddenArgType,
		establishmentsPluralFn: HiddenArgType,
		usersPluralFn: HiddenArgType,
	},
});

export const SelectAll = generateStory({
	name: 'Select all',
	description: '',
	template: `<lu-multi-select
	withSelectAll
	[totalCount]="legumes.length"
	[withSelectAllDisplayerLabelFn]="legumesPluralFn"
	[clearable]="clearable"
	[loading]="loading"
	[(ngModel)]="legumeSelection"
	[options]="legumes | filterLegumes:clue"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	(clueChange)="clue = $event"
/>
<pr-story-model-display>{{ legumeSelection | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent', 'LuMultiSelectWithSelectAllDirective'],
		'@lucca-front/ng/core-select': ['LuCoreSelectTotalCountDirective'],
	},
	storyPartial: {
		argTypes: {
			legumeSelection: HiddenArgType,
		},
		args: {
			legumeSelection: { mode: 'none' },
			keepSearchAfterSelection: false,
		},
	},
});

export const Basic = generateStory({
	name: 'Basic',
	description: '',
	template: `<lu-multi-select
	#selectRef
	[clearable]="clearable"
	[loading]="loading"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	(clueChange)="clue = $event"
	[maxValuesShown]="maxValuesShown"
/>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
	storyPartial: {
		args: {
			selectedLegumes: [],
			keepSearchAfterSelection: false,
		},
		argTypes: {
			clearable: { control: { type: 'boolean' }, table: { category: 'inputs' } },
			maxValuesShown: { control: { type: 'number' }, table: { category: 'inputs' } },
		},
	},
});

export const InputWidth = generateStory({
	name: 'Input Width',
	description: `L’input \`width\` contraint la largeur du select lui-même, sur la même échelle que le \`width\` du form field : la valeur correspond à des demi-rem (30 → 15rem, soit 240px). Le label et l’inline message du form field, eux, gardent la largeur du form field.`,
	template: `<lu-form-field label="Légumes" inlineMessage="Ce message d’aide est volontairement long pour vérifier qu’il occupe toute la largeur du form field et ne se cale pas sur la largeur réduite du select." [width]="widthOnInput ? null : width">
	<lu-multi-select
		[width]="widthOnInput ? width : null"
		[(ngModel)]="selectedLegumes"
		[options]="legumes | filterLegumes:clue"
		(clueChange)="clue = $event"
	/>
</lu-form-field>`,
	neededImports: {
		'@lucca-front/ng/form-field': ['FormFieldComponent'],
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
	storyPartial: {
		args: {
			selectedLegumes: [],
			width: 30,
			widthOnInput: true,
		},
		argTypes: {
			width: {
				control: { type: 'select' },
				options: [null, 10, 20, 30, 40, 50, 60],
				table: { category: 'inputs', type: { summary: 'FormFieldWidth | null' } },
			},
			widthOnInput: {
				name: '↳ widthOnInput',
				if: { arg: 'width', truthy: true },
				control: { type: 'boolean' },
				description: 'Applique la largeur au select plutôt qu’au <lu-form-field> : le label et le message d’aide gardent toute la largeur.',
				table: { category: 'inputs' },
			},
		},
	},
});

export const WithFormField = generateStory({
	name: 'With form field',
	description: `Encapsulé dans un \`lu-form-field\`, le select est associé à son label, qui reste la façon recommandée de nommer le champ. Sous le breakpoint S, le panneau s’ouvre en bottom sheet et reprend ce label comme titre.`,
	template: `<lu-form-field label="Légumes" tooltip="Plusieurs légumes possibles" inlineMessage="Choisissez vos légumes préférés">
	<lu-multi-select
		#selectRef
		[clearable]="clearable"
		[loading]="loading"
		[keepSearchAfterSelection]="keepSearchAfterSelection"
		[(ngModel)]="selectedLegumes"
		[options]="legumes | filterLegumes:clue"
		(clueChange)="clue = $event"
		[maxValuesShown]="maxValuesShown"
	/>
</lu-form-field>`,
	neededImports: {
		'@lucca-front/ng/form-field': ['FormFieldComponent'],
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
	storyPartial: {
		args: {
			selectedLegumes: [],
			keepSearchAfterSelection: false,
		},
		argTypes: {
			clearable: { control: { type: 'boolean' }, table: { category: 'inputs' } },
			maxValuesShown: { control: { type: 'number' }, table: { category: 'inputs' } },
		},
	},
});

export const WithClue = generateStory({
	name: 'Clue',
	description: `Il est possible d'afficher une barre de recherche pour filtrer les options en écoutant l'évènement \`(clueChange)\`.`,
	template: `<lu-multi-select
	#selectRef
	[clearable]="clearable"
	[loading]="loading"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	(clueChange)="clue = $event"
	[maxValuesShown]="maxValuesShown"
/>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
	storyPartial: {
		args: {
			selectedLegumes: [],
			keepSearchAfterSelection: false,
		},
	},
});

export const ScrollOnOpen = generateStory({
	name: 'Scroll on open',
	description: `À l’ouverture, le panneau doit être positionné en haut de la liste (aucun défilement parasite), même si aucune valeur n’est sélectionnée.`,
	template: `<lu-multi-select
	#selectRef
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	(clueChange)="clue = $event"
/>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
	storyPartial: {
		args: {
			selectedLegumes: [],
		},
	},
});

export const WithMultiDisplayer = generateStory({
	name: 'With MultiDisplayer',
	description:
		'Il est possible de personnaliser le contenu de la valeur sélectionnée en utilisant la directive `luMultiDisplayer`. Le *template* prend le tableau contenant l’ensemble des valeurs sélectionnées.',
	template: `<lu-multi-select
	#selectRef
	[clearable]="clearable"
	[loading]="loading"
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	(clueChange)="clue = $event"
>
	<ng-container *luMultiDisplayer="let values; select: selectRef">
		<lu-multi-select-counter-displayer [selected]="values" [labelFn]="legumesPluralFn" />
	</ng-container>
</lu-multi-select>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent', 'LuMultiDisplayerDirective', 'LuMultiSelectCounterDisplayerComponent'],
	},
	storyPartial: {
		args: {
			selectedLegumes: [],
			keepSearchAfterSelection: false,
			// Storybook drops function args from meta, story args are injected as props by the generator's render.
			legumesPluralFn: (count: number) => ({ one: `${count} légume`, other: `${count} légumes` }),
		},
	},
});

export const AllAsDefaultValue = generateStory({
	name: 'With ContentDisplayer',
	description: 'Il est possible de personnaliser le contenu du displayer en utilisant la directive `luMultiDisplayer`. Avec le `ContentDisplayer` il est possible de lui passer n’importe quel contenu',
	template: `<lu-multi-select
	#selectRef
	[clearable]="clearable"
	[loading]="loading"
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	(clueChange)="clue = $event"
>
		<ng-container *luMultiDisplayer="let values; select: selectRef">
		@if (values.length === 0) {
			<lu-multi-select-content-displayer>🥔 All vegetables 🍆</lu-multi-select-content-displayer>
		} @else {
			<ng-container *luOptionOutlet="valuesTpl; value: values || []" />
		}
	</ng-container>
</lu-multi-select>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent', 'LuMultiDisplayerDirective', 'LuMultiSelectContentDisplayerComponent', 'LuMultiSelectDefaultDisplayerComponent'],
		'@lucca-front/ng/core-select': ['ɵLuOptionOutletDirective'],
	},
	storyPartial: {
		args: {
			valuesTpl: LuMultiSelectDefaultDisplayerComponent,
			selectedLegumes: [],
			keepSearchAfterSelection: false,
		},
	},
});

export const WithDisplayer = generateStory({
	name: 'With Displayer',
	description:
		'Il est possible de personnaliser le contenu des *chips* dans l’affichage de la valeur sélectionnée en utilisant la directive `luDisplayer`. Le *template* prend une option parmi les valeurs sélectionnées.',
	template: `<lu-multi-select
	#selectRef
	[options]="legumes | filterLegumes:clue"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	(clueChange)="clue = $event"
	[clearable]="clearable"
	[loading]="loading"
	[(ngModel)]="selectedLegumes"
	[maxValuesShown]="maxValuesShown"
>
	<span *luDisplayer="let legume; select: selectRef" [luTooltip]="'Vive les ' + legume.name + '!'">
		🥔 {{ legume.name }} 🥔
	</span>
</lu-multi-select>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent', 'LuMultiDisplayerDirective'],
		'@lucca-front/ng/core-select': ['LuDisplayerDirective'],
	},
	storyPartial: {
		args: {
			selectedLegumes: allLegumes.slice(0, 5),
			keepSearchAfterSelection: false,
		},
	},
});

export const WithPagination = generateStory({
	name: 'Pagination',
	description:
		'Il est possible de charger les options au fur et à mesure en écoutant l’évènement `(nextPage)`. Le tableau passé à `[options]` reste la liste complète : c’est au consommateur d’afficher la ligne de chargement via l’input `[loading]` pendant qu’il récupère la suite.',
	template: `<lu-multi-select
	#selectRef
	[(ngModel)]="selectedLegumes"
	[options]="(legumes | filterLegumes:clue).slice(0, page * 10)"
	(nextPage)="page = page + 1"
	(clueChange)="clue = $event"
	[maxValuesShown]="maxValuesShown"
>
	<ng-container *luOption="let legume; select: selectRef">{{ legume.name }}</ng-container>
</lu-multi-select>`,
	neededImports: {
		'@lucca-front/ng/core-select': ['LuOptionDirective'],
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
});

export const WithDisabledOptions = generateStory({
	name: 'Disabled options',
	description: 'Il est possible de désactiver certaines options en utilisant la directive `luDisabledOption` sur l’option.',
	template: `<lu-multi-select
	#selectRef
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	(clueChange)="clue = $event"
	[maxValuesShown]="maxValuesShown"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
>
	<ng-container *luOption="let legume; select: selectRef" [luDisabledOption]="legume.index % 2 === 0">{{ legume.name }}</ng-container>
</lu-multi-select>`,
	storyPartial: {
		args: {
			selectedLegumes: allLegumes.slice(0, 2),
		},
	},
	neededImports: {
		'@lucca-front/ng/core-select': ['LuOptionDirective', 'LuDisabledOptionDirective'],
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
});

export const WithCustomOptionTemplate = generateStory({
	name: 'Custom option template',
	description: 'Le template d’option occupe toute la largeur de la ligne : un contenu réparti avec `justify-content: space-between` aligne bien sa partie droite sur le bord de l’option.',
	template: `<lu-multi-select
	#selectRef
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	(clueChange)="clue = $event"
	[maxValuesShown]="maxValuesShown"
>
	<ng-container *luOption="let legume; select: selectRef">
		<span class="pr-u-displayFlex pr-u-justifyContentSpaceBetween">
			<span>{{ legume.name }}</span>
			<span>{{ colorNameByColor[legume.color] }}</span>
		</span>
	</ng-container>
</lu-multi-select>`,
	storyPartial: {
		args: {
			selectedLegumes: [],
			colorNameByColor,
		},
	},
	neededImports: {
		'@lucca-front/ng/core-select': ['LuOptionDirective'],
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
});

export const ApiV3 = generateStory({
	name: 'Api V3',
	description: 'Pour récupérer automatiquement les options depuis une api V3 avec pagination et recherche, il suffit d’utiliser la directive `apiV3`.',
	template: `<lu-multi-select
	apiV3="/api/v3/axisSections"
	withSelectAll
	[withSelectAllDisplayerLabelFn]="sectionsPluralFn"
	[(ngModel)]="selectedAxisSection"
	[maxValuesShown]="maxValuesShown"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
/>
<pr-story-model-display>{{ selectedAxisSection | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent', 'LuMultiSelectWithSelectAllDirective'],
		'@lucca-front/ng/core-select/api': ['LuCoreSelectApiV3Directive'],
	},
	storyPartial: {
		args: {
			selectedAxisSection: { mode: 'none' },
		},
	},
});

export const ApiV4 = generateStory({
	name: 'Api V4',
	description: 'Pour récupérer automatiquement les options depuis une api V4 avec pagination et recherche, il suffit d’utiliser la directive `apiV4`.',
	template: `<lu-multi-select
	withSelectAll
	[withSelectAllDisplayerLabelFn]="establishmentsPluralFn"
	apiV4="/organization/structure/api/establishments"
	[(ngModel)]="selectedEstablishment"
	[maxValuesShown]="maxValuesShown"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
/>
<pr-story-model-display>{{ selectedEstablishment | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent', 'LuMultiSelectWithSelectAllDirective'],
		'@lucca-front/ng/core-select/api': ['LuCoreSelectApiV4Directive'],
	},
	storyPartial: {
		args: {
			selectedEstablishment: { mode: 'none' },
		},
	},
});

export const Establishment = generateStory({
	name: 'Establishment Select',
	description: 'Pour saisir un établissement, il suffit d’utiliser la directive `establishments`',
	template: `<lu-multi-select
	establishments
	[(ngModel)]="selectedEstablishments"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
/>
<pr-story-model-display>{{ selectedEstablishments | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/establishment': ['LuCoreSelectEstablishmentsDirective'],
	},
	storyPartial: {
		args: {
			selectedEstablishment: { mode: 'none' },
		},
	},
});

export const MyEstablishment = generateStory({
	name: 'Establishment Select with my establishment',
	description: `Avec \`displayMyEstablishmentOption\`, l’établissement de l’utilisateur connecté est proposé en premier, hors des groupes par unité légale, tant que la recherche est vide.

L’application doit le fournir avec \`provideCoreSelectCurrentEstablishmentId(() => …)\` dans son AppModule ou son app.config.ts, sinon l’option n’est pas affichée.`,
	template: `<lu-multi-select
	establishments
	displayMyEstablishmentOption
	[(ngModel)]="selectedEstablishments"
/>
<pr-story-model-display>{{ selectedEstablishments | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/establishment': ['LuCoreSelectEstablishmentsDirective', 'provideCoreSelectCurrentEstablishmentId'],
	},
	storyPartial: {
		args: {
			selectedEstablishment: { mode: 'none' },
		},
	},
});

export const EstablishmentCustomUrl = generateStory({
	name: 'Establishment Select with custom url',
	description: 'Une `url` personnalisée qui ignore `legalUnitId` : « Tout sélectionner » sur une unité légale ne doit cocher que ses établissements.',
	template: `<lu-multi-select
	establishments
	url="/custom/api/establishments"
	[(ngModel)]="selectedEstablishments"
/>
<pr-story-model-display>{{ selectedEstablishments | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/establishment': ['LuCoreSelectEstablishmentsDirective'],
	},
	storyPartial: {
		args: {
			selectedEstablishment: { mode: 'none' },
		},
	},
});

export const Department = generateStory({
	name: 'Departement Select',
	description: 'Pour saisir un département, il suffit d’utiliser la directive `departments`',
	template: `<lu-multi-select
	departments
	[(ngModel)]="selectedDepartements"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
/>{{ selectedDepartements | json }}`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/departments': ['LuCoreSelectDepartmentsDirective'],
	},
	storyPartial: {
		args: {
			selectedDepartments: { mode: 'none' },
		},
	},
});

export const MyDepartment = generateStory({
	name: 'Department Select with my department',
	description: `Avec \`displayMyDepartmentOption\`, le département de l’utilisateur connecté est proposé en premier tant que la recherche est vide. Il reste aussi à sa place dans l’arbre.

Comme les autres départements parents, il sélectionne au clic ses sous-départements, qui ne sont pas réaffichés, et ses actions permettent de ne sélectionner que lui ou que ses sous-départements.

L’application doit le fournir avec \`provideCoreSelectCurrentDepartmentId(() => …)\` dans son AppModule ou son app.config.ts, sinon l’option n’est pas affichée.`,
	template: `<lu-multi-select
	departments
	displayMyDepartmentOption
	[(ngModel)]="selectedDepartements"
/>
<pr-story-model-display>{{ selectedDepartements | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/department': ['LuCoreSelectDepartmentsDirective', 'provideCoreSelectCurrentDepartmentId'],
	},
	storyPartial: {
		args: {
			selectedDepartments: { mode: 'none' },
		},
	},
});

export const DynamicDepartment = generateStory({
	name: 'Dynamic Department Select',
	description: `Avec \`dynamicDepartments\`, sélectionner un département enregistre une règle : elle couvre ses sous-départements actuels et futurs. La valeur est une liste de départements portant \`includeChildren\`.

Les actions d’un département permettent de ne sélectionner que lui, ou que ses sous-départements. Décocher un sous-département remplace la règle par une liste figée.

Cette directive remplace \`departments\` et n’est pas compatible avec \`withSelectAll\`.`,
	template: `<lu-multi-select
	dynamicDepartments
	clearable
	[(ngModel)]="selectedDynamicDepartments"
/>
<pr-story-model-display>{{ selectedDynamicDepartments | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/dynamic-department': ['LuCoreSelectDynamicDepartmentsDirective'],
	},
	storyPartial: {
		args: {
			selectedDynamicDepartments: [{ id: 18, name: 'Lucca UK', includeChildren: true }],
		},
	},
});

export const Tree = generateStory({
	name: 'Tree Select',
	description: '',
	template: `<lu-multi-select
	[options]="legumes | filterLegumes:clue"
	(clueChange)="clue = $event"
	[treeSelect]="groupingFn"
	[(ngModel)]="selectedTree"
/>{{ selectedTree | json }}`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent', 'LuMultiSelectWithSelectAllDirective'],
		'@lucca-front/ng/tree-select': ['TreeSelectDirective'],
	},
	storyPartial: {
		argTypes: {
			groupingFn: HiddenArgType,
		},
		args: {
			groupingFn: (legume: ILegume, items: ILegume[]) => {
				const parent = items.find((l) => l.color === legume.color);
				if (!parent || parent === legume) {
					return null;
				}
				return parent;
			},
		},
	},
});

export const User = generateStory({
	name: 'User Select',
	description: 'Pour saisir des utilisateurs, il suffit d’utiliser la directive `users`',
	template: `<lu-multi-select
	users
	[(ngModel)]="selectedUsers"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
/>`,
	storyPartial: {
		args: {
			keepSearchAfterSelection: false,
		},
	},
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/user': ['LuCoreSelectUsersDirective'],
	},
});

export const UserWithSelectAll = generateStory({
	name: 'User Select (select all)',
	description: 'Pour saisir des utilisateurs, il suffit d’utiliser la directive `users` et `withSelectAll`',
	template: `<lu-multi-select
	users
	withSelectAll
	[withSelectAllDisplayerLabelFn]="usersPluralFn"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	[(ngModel)]="selectedUsers"
/>`,
	storyPartial: {
		args: {
			keepSearchAfterSelection: false,
		},
	},
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/user': ['LuCoreSelectUsersDirective'],
	},
});

export const FormerUser = generateStory({
	name: 'User Select (with former)',
	description: 'Pour saisir des utilisateurs, il suffit d’utiliser la directive `users`',
	template: `<lu-multi-select
	users
	enableFormerEmployees
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	[(ngModel)]="selectedUsers"
/>`,
	storyPartial: {
		args: {
			keepSearchAfterSelection: false,
		},
	},
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/user': ['LuCoreSelectUsersDirective'],
	},
});

export const JobQualification = generateStory({
	name: 'JobQualification Select',
	description: 'Pour saisir une qualification, il suffit d’utiliser la directive `jobQualifications`',
	template: `<lu-multi-select
	jobQualifications
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	[(ngModel)]="selectedJobQualifications"
/>`,
	storyPartial: {
		args: {
			keepSearchAfterSelection: false,
		},
	},
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/job-qualification': ['LuCoreSelectJobQualificationsDirective'],
	},
});

export const OccupationCategory = generateStory({
	name: 'OccupationCategory Select',
	description: 'Pour saisir une catégorie d’occupation, il suffit d’utiliser la directive `occupationCategories`',
	template: `<lu-multi-select
	placeholder="Placeholder..."
	occupationCategories
	[(ngModel)]="selectedOccupationCategories"
/>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/occupation-category': ['LuCoreSelectOccupationCategoriesDirective'],
	},
});

export const LegalEntities = generateStory({
	name: 'LegalEntity Select',
	description: 'Pour saisir une entité légale, il suffit d’utiliser la directive `legalEntities`',
	template: `<lu-multi-select
	legalEntities
	[(ngModel)]="selectedLegalEntities"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
/>
<pr-story-model-display>{{ selectedLegalEntities | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/legal-entities': ['LuCoreSelectLegalEntitiesDirective'],
	},
	storyPartial: {
		args: {
			selectedLegalEntities: [],
		},
	},
});

export const LegalEntitiesWithArchived = generateStory({
	name: 'LegalEntity Select with Archived',
	description: 'Utiliser l’input `enableArchivedLegalEntities` pour afficher un bouton dans le panel permettant d’inclure les entités légales archivées.',
	template: `<lu-multi-select
	legalEntities
	[enableArchivedLegalEntities]="true"
	[(ngModel)]="selectedLegalEntities"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
/>
<pr-story-model-display>{{ selectedLegalEntities | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/legal-entities': ['LuCoreSelectLegalEntitiesDirective', 'LuCoreSelectArchivedLegalEntitiesComponent'],
	},
	storyPartial: {
		args: {
			selectedLegalEntities: [],
		},
	},
});

export const LegalEntitiesEstablishments = generateStory({
	name: 'LegalEntity and Establishment Select',
	description: `Pour saisir des entités légales et leurs établissements dans un même champ, il suffit d’utiliser la directive \`legalEntitiesEstablishments\`.

Une entité légale sélectionnée est une règle : elle couvre ses établissements, y compris ceux créés plus tard. La valeur publiée sépare donc les deux niveaux, \`{ legalEntities, establishments }\`, et un champ obligatoire utilise le validateur \`luLegalEntityEstablishmentRequired\`.`,
	template: `<lu-multi-select
	legalEntitiesEstablishments
	[maxValuesShown]="20"
	[(ngModel)]="selectedLegalEntitiesEstablishments"
/>
<pr-story-model-display>{{ selectedLegalEntitiesEstablishments | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
		'@lucca-front/ng/core-select/legal-entity-establishment': ['LuCoreSelectLegalEntitiesEstablishmentsDirective'],
	},
	storyPartial: {
		args: {
			selectedLegalEntitiesEstablishments: { legalEntities: [], establishments: [] },
		},
	},
});

export const GroupBy = generateStory({
	name: 'Group options',
	description: 'Pour grouper les options, il suffit d’utiliser la directive `luOptionGroup`.',
	template: `<lu-multi-select
	#selectRef
	class="textfield-input"
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue | sortLegumes:(clue ? ['name', legumeColor] : [legumeColor])"
	(clueChange)="clue = $event"
	[maxValuesShown]="maxValuesShown"
	clearable
>
	<ng-container *luOptionGroup="let group by legumeColor; select: selectRef">
		Légume {{colorNameByColor[group.key]}}{{group.options.length > 1 ? 's' : ''}}
	</ng-container>
</lu-multi-select>
<pr-story-model-display>{{ selectedLegumes | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/core-select': ['LuOptionDirective', 'LuOptionGroupDirective'],
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
	storyPartial: {
		args: {
			legumeColor: (legume: ILegume) => legume.color,
			colorNameByColor,
		},
	},
});

export const GroupBySelectAll = generateStory({
	name: 'Group options (with selectAll)',
	description: 'Pour grouper les options, il suffit d’utiliser la directive `luOptionGroup`.',
	template: `<lu-multi-select
	#selectRef
	withSelectAll
	[withSelectAllDisplayerLabelFn]="legumesPluralFn"
	[totalCount]="legumes.length"
	class="textfield-input"
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue | sortLegumes:(clue ? ['name', legumeColor] : [legumeColor])"
	(clueChange)="clue = $event"
	[maxValuesShown]="maxValuesShown"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
>
	<ng-container *luOptionGroup="let group by legumeColor; select: selectRef">
		Légume {{colorNameByColor[group.key]}}{{group.options.length > 1 ? 's' : ''}}
	</ng-container>
</lu-multi-select>
<pr-story-model-display>{{ selectedLegumes | json }}</pr-story-model-display>`,
	neededImports: {
		'@lucca-front/ng/core-select': ['LuOptionDirective', 'LuOptionGroupDirective', 'LuCoreSelectTotalCountDirective'],
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent', 'LuMultiSelectWithSelectAllDirective'],
	},
	storyPartial: {
		args: {
			selectedLegumes: { mode: 'none' },
			legumeColor: (legume: ILegume) => legume.color,
			colorNameByColor,
		},
	},
});

export const TestDynamicDisabled = generateStory({
	name: '[test] Dynamic disabled',
	description: 'technical test to check dynamic disabled',
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
	template: `<lu-multi-select
	#selectRef
	[clearable]="clearable"
	[loading]="loading"
	[disabled]="dynamicDisabled | async"
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	(clueChange)="clue = $event"
	[maxValuesShown]="maxValuesShown"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
/>`,
	storyPartial: {
		args: {
			selectedLegumes: allLegumes.slice(0, 15),
			dynamicDisabled: interval(2000).pipe(
				map((n) => !!(n % 2)),
				startWith(true),
			),
		} as any,
		argTypes: {
			clearable: { control: { type: 'boolean' }, table: { category: 'inputs' } },
			maxValuesShown: { control: { type: 'number' }, table: { category: 'inputs' } },
		},
	},
});

export const AddOption = generateStory({
	name: 'Add option',
	description: 'Pour ajouter une option, il suffit d’utiliser l’input `addOptionStrategy` et de s’abonner à l’output `addOption`. Le label est customisable via l’input `addOptionLabel`.',
	template: `<div class="pr-u-marginBlockEnd200">There is {{ legumes.length }} legumes in the list.</div>
<lu-multi-select
	#selectRef
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	[addOptionLabel]="'Ajouter ' + (clue || 'un légume')"
	[addOptionStrategy]="addOptionStrategy"
	(clueChange)="clue = $event"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
	(addOption)="legumes = addLegume($event, legumes); selectedLegumes = selectLegume(legumes[legumes.length - 1], selectedLegumes)"
/>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
	storyPartial: {
		argTypes: {
			addOptionLabel: {
				control: { type: 'text' },
				description: 'Label affiché sur le bouton d’ajout d’option.',
				table: { category: 'inputs' },
			},
			addOptionStrategy: {
				description: 'Définit les conditions pour afficher le bouton d’ajout d’option.',
				options: ['never', 'always', 'if-empty-clue', 'if-not-empty-clue'],
				control: {
					type: 'select',
				},
				table: { category: 'inputs' },
			},
		},
		args: {
			addOptionLabel: 'Ajouter un légume',
			addOptionStrategy: 'always',
			addLegume: (name: string, existing: ILegume[]) => [
				...existing,
				{
					name: name || 'Légume sans titre',
					index: existing.length,
					color: existing[0].color,
				},
			],
			selectLegume: (legume: ILegume, legumes: ILegume[]) => [...legumes, legume],
		},
	},
});

export const CustomPanelHeader = generateStory({
	name: 'Custom Panel Header',
	description: 'Pour customiser l’en-tête du panel, il suffit d’utiliser la directive `luSelectPanelHeader`.',
	template: `<lu-multi-select
	#selectRef
	[(ngModel)]="selectedLegumes"
	[options]="legumes | filterLegumes:clue"
	(clueChange)="clue = $event"
	[keepSearchAfterSelection]="keepSearchAfterSelection"
>
	<h1 *luSelectPanelHeader="selectRef">Custom Header</h1>
</lu-multi-select>`,
	neededImports: {
		'@lucca-front/ng/core-select': ['LuCoreSelectPanelHeaderDirective'],
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
});

export const IntlOverride = generateStory({
	name: 'Intl Override',
	description: `Il est possible de personnaliser les traductions du composant en utilisant l'input \`[intl]\`. Cela permet de surcharger les labels par défaut (placeholder, search, clear, emptyResults, selectAll, etc.).`,
	template: `<lu-multi-select
	#selectRef
	[options]="legumes | filterLegumes:clue"
	(clueChange)="clue = $event"
	[(ngModel)]="selectedLegumes"
	[intl]="{
		placeholder: 'Choose vegetables...',
		search: 'Search for vegetables',
		clear: 'Remove all',
		clearSearch: 'Clear the search field',
		emptyResults: 'No vegetables found matching your search.',
		emptyOptions: 'No vegetables available.',
		emptySelection: 'No vegetables selected.',
		expand: 'Show more',
		reduce: 'Show less',
		selectAll: 'Select all vegetables',
		unselectAll: 'Unselect all vegetables',
		loading: 'Fetching vegetables...'
	}"
	clearable
/>`,
	neededImports: {
		'@lucca-front/ng/multi-select': ['LuMultiSelectInputComponent'],
	},
	storyPartial: {
		args: {
			selectedLegumes: [],
		},
	},
});

const meta: Meta<InputAlias<LuMultiSelectInputStoryComponent, SelectCommonAliasInput>> = {
	title: 'Documentation/Forms/MultiSelect',
	argTypes: {
		intl: intlArgType([luCoreSelectTranslations, luMultiSelectTranslations], 'ILuMultiSelectLabel & LuCoreSelectLabel'),
	},
	component: LuMultiSelectInputComponent,
	decorators: [
		moduleMetadata({
			imports: [
				I18nPluralPipe,
				FormsModule,
				FilterLegumesPipe,
				FormFieldComponent,
				SortLegumesPipe,
				LuMultiSelectInputComponent,
				LuMultiDisplayerDirective,
				ɵLuOptionOutletDirective,
				LuMultiSelectWithSelectAllDirective,
				LuOptionDirective,
				LuOptionGroupDirective,
				LuDisplayerDirective,
				LuTooltipModule,
				LuCoreSelectApiV3Directive,
				LuCoreSelectApiV4Directive,
				LuCoreSelectTotalCountDirective,
				LuCoreSelectEstablishmentsDirective,
				LuCoreSelectDepartmentsDirective,
				LuCoreSelectDynamicDepartmentsDirective,
				LuCoreSelectUsersDirective,
				LuCoreSelectJobQualificationsDirective,
				LuCoreSelectLegalEntitiesEstablishmentsDirective,
				LuCoreSelectLegalEntitiesDirective,
				LuCoreSelectArchivedLegalEntitiesComponent,
				LuCoreSelectOccupationCategoriesDirective,
				LuCoreSelectPanelHeaderDirective,
				LuDisabledOptionDirective,
				LuMultiSelectDisplayerInputDirective,
				LuMultiSelectCounterDisplayerComponent,
				LuMultiSelectContentDisplayerComponent,
				AsyncPipe,
				TreeSelectDirective,
				FormFieldComponent,
				StoryModelDisplayComponent,
			],
		}),
		applicationConfig({
			providers: [
				provideAnimations(),
				provideHttpClient(),
				provideCoreSelectCurrentUserId(() => 66),
				provideCoreSelectCurrentEstablishmentId(() => 13),
				provideCoreSelectCurrentDepartmentId(() => 11),
			],
		}),
	],
	args: {
		legumes: allLegumes,
		clearable: true,
		keepSearchAfterSelection: false,
		loading: false,
		maxValuesShown: 500,
		selectedLegumes: [],
		page: 1,
		legumesPluralFn: (count: number) => ({ one: `${count} légume`, other: `${count} légumes` }),
		sectionsPluralFn: (count: number) => ({ one: `${count} section`, other: `${count} sections` }),
		establishmentsPluralFn: (count: number) => ({ one: `${count} établissement`, other: `${count} établissements` }),
		usersPluralFn: (count: number) => ({ one: `${count} utilisateur`, other: `${count} utilisateurs` }),
	},
	parameters: {
		docs: {
			description: {
				component: Basic.parameters?.['docs'].description.story,
			},
		},
	},
};

export default meta;
