import { finn } from '@/stories/users/user.mocks';
import { provideHttpClient } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ILuUser, LuUserDisplayModule } from '@lucca-front/ng/user';
import { LuUserPopoverDirective } from '@lucca-front/ng/user-popover';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

interface UserPopoverStory {
	luUserPopover: ILuUser;
	luUserPopoverDisabled: boolean;
	luPopoverOpenDelay: number;
	luPopoverCloseDelay: number;
}

export default {
	title: 'Documentation/Users/UserPopover/Angular',
	component: LuUserPopoverDirective,
	decorators: [moduleMetadata({ imports: [LuUserPopoverDirective, LuUserDisplayModule] }), applicationConfig({ providers: [provideAnimations(), provideHttpClient(), provideRouter([])] })],
	argTypes: {
		luUserPopover: {
			control: { type: 'object' },
			description: 'Utilisateur dont la fiche est affichée au survol ou au focus.',
			table: { category: 'inputs', type: { summary: 'ILuUser' } },
		},
		luUserPopoverDisabled: {
			control: { type: 'boolean' },
			description: 'Désactive l’ouverture de la popover.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		luPopoverOpenDelay: {
			control: { type: 'number' },
			description: 'Délai d’ouverture de la popover (en ms).',
			table: { category: 'inputs', defaultValue: { summary: '300' } },
		},
		luPopoverCloseDelay: {
			control: { type: 'number' },
			description: 'Délai de fermeture de la popover (en ms).',
			table: { category: 'inputs', defaultValue: { summary: '100' } },
		},
	},
} as Meta;

export const Basic: StoryObj<UserPopoverStory & { luUserPopoverCustomContent: string }> = {
	render: ({ luUserPopoverCustomContent, ...args }) => {
		// Only the inputs set to a non-default value are written, to keep the displayed source short
		const attributes = [
			'type="button"',
			'class="userPopover_trigger"',
			'[luUserPopover]="luUserPopover"',
			args.luUserPopoverDisabled ? '[luUserPopoverDisabled]="true"' : '',
			args.luPopoverOpenDelay !== 300 ? `luPopoverOpenDelay="${args.luPopoverOpenDelay}"` : '',
			args.luPopoverCloseDelay !== 100 ? `luPopoverCloseDelay="${args.luPopoverCloseDelay}"` : '',
			luUserPopoverCustomContent ? '[luUserPopoverCustomContent]="customContent"' : '',
			'translate="no"',
		]
			.filter(Boolean)
			.join(' ');
		const customContentTemplate = luUserPopoverCustomContent ? `\n<ng-template #customContent let-user>${luUserPopoverCustomContent}</ng-template>` : '';
		return {
			props: args,
			template: `<button ${attributes}>{{ luUserPopover | luUserDisplay: 'lf' }}</button>${customContentTemplate}`,
		};
	},
	argTypes: {
		luUserPopoverCustomContent: {
			control: { type: 'text' },
			description: 'Ajoute un contenu personnalisé en bas de la popover. Le collaborateur est disponible avec `let-user`.',
			table: { category: 'inputs', type: { summary: 'TemplateRef<LuUserPopoverCustomContentContext> | null' }, defaultValue: { summary: 'null' } },
		},
	},
	args: {
		luUserPopover: finn,
		luUserPopoverDisabled: false,
		luPopoverOpenDelay: 300,
		luPopoverCloseDelay: 100,
		luUserPopoverCustomContent: '',
	},
	parameters: {
		controls: {
			include: ['luUserPopover', 'luUserPopoverDisabled', 'luPopoverOpenDelay', 'luPopoverCloseDelay', 'luUserPopoverCustomContent'],
		},
	},
};
