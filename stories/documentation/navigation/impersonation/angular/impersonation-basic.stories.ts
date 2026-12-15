import { JsonPipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';

import { luCoreSelectUserTranslations, provideCoreSelectCurrentUserId } from '@lucca-front/ng/core-select/user';
import { ImpersonationComponent, luImpersonationTranslations } from '@lucca-front/ng/impersonation';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { generateInputs, intlArgType } from '../../../../helpers/stories';

import { StoryModelDisplayComponent } from '../../../../helpers/story-model-display.component';

const me = { id: 66, picture: null, department: { id: 3, name: 'Commercial' }, firstName: 'Pierre', lastName: 'Durand' };

const meta = {
	title: 'Documentation/Navigation/Impersonation/Angular/Basic',
	component: ImpersonationComponent,
	argTypes: {
		enableFormerEmployees: {
			control: {
				type: 'boolean',
			},
			description: 'Inclus les collaborateurs partis',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		selectedUser: {
			description: 'Collaborateur actuellement incarné. Two-way.',
			control: false,
			table: { category: 'models', type: { summary: 'ILuUser' } },
		},
		clear: {
			description: 'Événement déclenché lorsque l’incarnation est réinitialisée.',
			action: 'clear',
			control: false,
			table: { category: 'outputs', type: { summary: 'void' } },
		},
		intl: intlArgType([luCoreSelectUserTranslations, luImpersonationTranslations], 'LuImpersonationTranslations & LuCoreSelectUserTranslations'),
		uniqueOperationIds: {
			control: {
				type: 'object',
			},
			description: 'Restreint les utilisateurs à ceux accessibles via ces opérations uniques. Prioritaire sur operationIds et appInstanceId.',
			table: { category: 'inputs' },
		},
		operationIds: {
			type: 'object',
			control: {
				type: 'object',
			},
			description: '[Deprecated] Remplacé par <code>uniqueOperationIds</code>. Opérations qui restreignent les utilisateurs, dans l’appInstanceId.',
			table: { category: 'deprecated 💀', jsDocTags: null },
		},
		appInstanceId: {
			type: 'number',
			control: {
				type: 'number',
			},
			description: '[Deprecated] Remplacé par <code>uniqueOperationIds</code>. Instance d’application où sont résolus les operationIds.',
			table: { category: 'deprecated 💀', jsDocTags: null },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [ImpersonationComponent, StoryModelDisplayComponent, JsonPipe],
		}),
		applicationConfig({ providers: [provideHttpClient(), provideCoreSelectCurrentUserId(() => 66)] }),
	],
	render: (args) => {
		const { clear, selectedUser, ...inputs } = args;
		return {
			template: `<lu-impersonation [(selectedUser)]="example" ${generateInputs(inputs, meta.argTypes)} (clear)="example = me; onClear()" />

<pr-story-model-display>{{example | json}}</pr-story-model-display>
`,
			props: {
				example: me,
				me,
				onClear: () => clear?.(),
			},
		};
	},
} as Meta;

export default meta;

export const Basic: StoryObj = {
	args: { enableFormerEmployees: false },
};
