import { allLegumes, FilterLegumesPipe, ILegume } from '@/stories/forms/select/select.utils';
import { provideHttpClient } from '@angular/common/http';
import { LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { provideAnimations } from '@angular/platform-browser/animations';
import { LuCoreSelectTotalCountDirective } from '@lucca-front/ng/core-select';
import { LuCoreSelectDepartmentsDirective } from '@lucca-front/ng/core-select/department';
import { DateInputComponent, DateRangeInputComponent } from '@lucca-front/ng/date2';
import { FilterPillComponent, luFilterPillsTranslations } from '@lucca-front/ng/filter-pills';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { CheckboxInputComponent, TextInputComponent } from '@lucca-front/ng/forms';
import { LuMultiSelectInputComponent, LuMultiSelectWithSelectAllDirective } from '@lucca-front/ng/multi-select';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { TreeSelectDirective } from '@lucca-front/ng/tree-select';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

import { StoryModelDisplayComponent } from '../../../../helpers/story-model-display.component';
import { intlArgType, setStoryOptions } from '@/helpers/stories';
import { IconsList } from '@/stories/icons-list';

const meta = {
	title: 'Documentation/Forms/FiltersPills/FilterPills/Angular',
	decorators: [
		moduleMetadata({
			imports: [
				FilterPillComponent,
				CheckboxInputComponent,
				FormsModule,
				DateRangeInputComponent,
				DateInputComponent,
				StoryModelDisplayComponent,
				LuSimpleSelectInputComponent,
				LuMultiSelectInputComponent,
				LuCoreSelectDepartmentsDirective,
				FilterLegumesPipe,
				FormFieldComponent,
				TextInputComponent,
				FilterLegumesPipe,
				TreeSelectDirective,
				LuMultiSelectWithSelectAllDirective,
				LuCoreSelectTotalCountDirective,
			],
		}),
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }, provideAnimations(), provideHttpClient()],
		}),
	],
	argTypes: {
		label: {
			description: 'Modifie le label du filtre.',
			table: { category: 'inputs' },
		},
		placeholder: {
			control: { type: 'text' },
			description: 'Remplace le texte affiché lorsque le filtre est vide.',
			table: { category: 'inputs' },
		},
		icon: {
			options: setStoryOptions(IconsList.filter((i) => !i.deprecated).map((i) => i.icon)),
			control: { type: 'select' },
			description: 'Remplace l’icône affichée à droite du filtre.',
			table: { category: 'inputs' },
		},
		clearable: {
			description: 'Affiche une croix pour réinitialiser le filtre si celui-ci est renseigné.',
			table: { category: 'inputs (select, date)' },
		},
		defaultValue: {
			description: 'Valeur par défaut du filtre, restaurée par la croix. Le formulaire doit déjà la contenir à l’initialisation.',
			control: {
				type: 'boolean',
			},
			table: { category: 'inputs (select, date)' },
		},
		disabled: {
			description: 'Désactive le filtre « Légume (multi) », renseigné avec une valeur : un filtre désactivé ne peut pas être vidé.',
			control: {
				type: 'boolean',
			},
			table: { category: 'inputs (multi-select)' },
		},
		filterPillLabelPluralFn: {
			description: 'Fonction qui reçoit le nombre d’éléments sélectionnés et renvoie le label affiché quand il y en a plusieurs.',
			table: { category: 'inputs (multi-select)', type: { summary: '(count: number) => string | LuPluralForms' } },
		},
		intl: intlArgType(luFilterPillsTranslations, 'LuFilterPillsLabel'),
	},
	render: (args) => {
		const clearableProperty = args['clearable'] ? '' : 'clearable="false" ';
		const disabledPill = args['disabled'] ? 'disabled' : '';
		const withDefault = !!args['defaultValue'];
		const multiDefault = withDefault && !args['disabled'];
		const label = args['label'];
		const filterPillLabelPlural = args['filterPillLabelPluralFn'];
		const placeholder = args['placeholder'] ? ` placeholder="${args['placeholder']}"` : '';
		const icon = args['icon'] ? ` icon="${args['icon']}"` : '';
		return {
			props: {
				simpleSelect: withDefault ? allLegumes[0] : null,
				multiSelect: multiDefault ? allLegumes.slice(0, 2) : [],
				defaultLegume: allLegumes[0],
				defaultLegumes: allLegumes.slice(0, 2),
				defaultDate: new Date(2025, 0, 1),
				defaultPeriod: { start: new Date(2025, 0, 1), end: new Date(2025, 0, 31) },
				disabledLegumes: [allLegumes[0]],
				date: withDefault ? new Date(2025, 0, 1) : null,
				dateRange: withDefault ? { start: new Date(2025, 0, 1), end: new Date(2025, 0, 31) } : null,
				legumes: allLegumes,
				legumesPluralFn: (count: number) => `${count} ${filterPillLabelPlural}`,
				treeLegumesPluralFn: (count: number) => `${count} légumes`,
				departmentsPluralFn: (count: number) => `${count} départements`,
				groupingFn: (legume: ILegume) => {
					const parent = allLegumes.find((l) => l.color === legume.color);
					if (parent === legume) {
						return null;
					}
					return parent;
				},
			},

			template: `<lu-filter-pill label="Inclure les collaborateurs partis">
	<lu-checkbox-input [ngModel]="false"></lu-checkbox-input>
</lu-filter-pill>
<lu-filter-pill label="${label} (multi)" name="legume"${placeholder}${icon}>
	<lu-multi-select ${args['disabled'] ? '[ngModel]="disabledLegumes"' : '[(ngModel)]="multiSelect"'} ${multiDefault ? '[defaultValue]="defaultLegumes" ' : ''}${clearableProperty}[options]="legumes | filterLegumes:clue" [totalCount]="legumes.length" (clueChange)="clue = $event" [filterPillLabelPluralFn]="legumesPluralFn" ${disabledPill} />
</lu-filter-pill>
<lu-filter-pill label="Legume (simple)" name="department">
	<lu-simple-select [(ngModel)]="simpleSelect" ${withDefault ? '[defaultValue]="defaultLegume" ' : ''}${clearableProperty}[options]="legumes | filterLegumes:clue" />
</lu-filter-pill>
<lu-filter-pill label="Départements" name="departments">
	<lu-multi-select [ngModel]="[]" ${clearableProperty}[filterPillLabelPluralFn]="departmentsPluralFn" departments />
</lu-filter-pill>
<lu-filter-pill label="Tree (simple)">
	<lu-simple-select [ngModel]="null" ${clearableProperty}[treeSelect]="groupingFn" [options]="legumes" />
</lu-filter-pill>
<lu-filter-pill label="Tree (multi)">
	<lu-multi-select [ngModel]="[]" ${clearableProperty}[filterPillLabelPluralFn]="treeLegumesPluralFn" [treeSelect]="groupingFn" [options]="legumes" />
</lu-filter-pill>
<lu-filter-pill label="Date de début">
	<lu-date-input [(ngModel)]="date" ${withDefault ? '[defaultValue]="defaultDate" ' : ''}${clearableProperty}/>
</lu-filter-pill>
<lu-filter-pill label="Période">
	<lu-date-range-input ${withDefault ? '[defaultValue]="defaultPeriod" ' : ''}${clearableProperty}[(ngModel)]="dateRange" />
</lu-filter-pill>`,
			styles: [
				`
	:host {
		display: flex;
		flex-wrap: wrap;
		gap: var(--pr-t-spacings-100);
	}`,
			],
		};
	},
} as Meta;

export default meta;

export const Basic: StoryObj<FilterPillComponent & { clearable: boolean; defaultValue: boolean; disabled: boolean; filterPillLabelPluralFn: string }> = {
	args: {
		label: 'Légume',
		clearable: true,
		defaultValue: false,
		disabled: false,
		filterPillLabelPluralFn: 'légumes',
	},
};
