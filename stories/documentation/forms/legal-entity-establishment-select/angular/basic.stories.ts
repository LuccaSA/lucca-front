import { JsonPipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { provideAnimations } from '@angular/platform-browser/animations';
import { LuCoreSelectLegalEntityEstablishmentDirective, LuLegalEntityEstablishmentSelection } from '@lucca-front/ng/core-select/legal-entity-establishment';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { LuMultiSelectInputComponent } from '@lucca-front/ng/multi-select';
import { applicationConfig, Meta, moduleMetadata } from '@storybook/angular-vite';
import { StoryModelDisplayComponent } from '@/helpers/story-model-display.component';

interface LegalEntityEstablishmentBasicStory {
	label: string;
	clearable: boolean;
	selection: LuLegalEntityEstablishmentSelection | null;
}

export default {
	title: 'Documentation/Forms/Legal entity establishment select/Angular/Basic',
	argTypes: {
		label: {
			description: 'Libellé du champ.',
			control: { type: 'text' },
			table: { category: 'inputs' },
		},
		clearable: {
			description: 'Affiche la croix qui vide la sélection.',
			control: { type: 'boolean' },
			table: { category: 'inputs' },
		},
		selection: {
			description: 'Sélection courante. Les deux niveaux sont publiés séparément : une entité légale est une règle, un établissement un élément.',
			control: false,
			table: { category: 'models', type: { summary: 'LuLegalEntityEstablishmentSelection' } },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [LuMultiSelectInputComponent, LuCoreSelectLegalEntityEstablishmentDirective, FormFieldComponent, FormsModule, JsonPipe, StoryModelDisplayComponent],
		}),
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }, provideAnimations(), provideHttpClient()],
		}),
	],
	render: (args: LegalEntityEstablishmentBasicStory) => ({
		props: { ...args },
		template: `<lu-form-field [label]="label">
	<lu-multi-select legalEntityEstablishment [maxValuesShown]="20" [clearable]="clearable" [(ngModel)]="selection" />
</lu-form-field>
<pr-story-model-display>{{ selection | json }}</pr-story-model-display>`,
	}),
} as Meta;

export const Basic = {
	args: {
		label: 'Entités légales et établissements',
		clearable: true,
		selection: { legalEntities: [], establishments: [] },
	},
};
