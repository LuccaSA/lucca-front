import { generateInputs } from '@/helpers/stories';
import { ApprobationInboxDetailComponent, ApprobationInboxDetailMainBlockComponent, ApprobationInboxHeaderComponent } from '@lucca-front/ng/approbation-inbox';
import { CalloutComponent } from '@lucca-front/ng/callout';
import { DropdownActionComponent, DropdownItemComponent, DropdownMenuComponent, LuDropdownTriggerDirective } from '@lucca-front/ng/dropdown';
import { StatusBadgeComponent } from '@lucca-front/ng/status-badge';
import { ListingComponent, ListingItemComponent } from '@lucca-front/ng/listing';
import { LuUserPictureComponent } from '@lucca-front/ng/user';
import { ButtonComponent } from '@lucca/prisme/button';
import { IconComponent } from '@lucca/prisme/icon';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

const meta = {
	title: 'Documentation/Structure/Approbation Inbox/Angular/Detail',
	argTypes: {
		insideDialog: {
			description: 'Adapte l’affichage du composant à une utilisation dans une dialog.',
			table: { category: 'inputs' },
		},
		label: {
			description: 'Titre affiché dans l’en-tête du composant. Requis.',
			table: { category: 'inputs (approbation-inbox-detail-header)' },
		},
		illustration: {
			description: 'Affiche une illustration au début de l’en-tête.',
			table: { category: 'story' },
		},
		headerContent: {
			description: 'Exemple d’informations complémentaires possibles sous le titre de l’en-tête.',
			table: { category: 'story' },
		},
		delegatedBy: {
			description: 'Nom de la personne à l’origine de la délégation si elle a lieu.',
			table: { category: 'inputs (approbation-inbox-detail-header)' },
		},
		overdue: {
			description: 'Affiche un badge de statut « En retard » à droite du titre. Ignoré si du contenu est projeté via `approbationInboxDetailTitleTrailing`.',
			table: { category: 'inputs (approbation-inbox-detail-header)' },
		},
		titleTrailing: {
			description: 'Exemple de contenu personnalisé projeté à droite du titre via `approbationInboxDetailTitleTrailing`. Remplace le badge `overdue`.',
			table: { category: 'story' },
		},
		moreActions: {
			description: 'Affiche un bouton d’actions tertaires sous forme de menu déroulant.',
			table: { category: 'story' },
		},
		callout: {
			description: 'Affiche un callout d’avertissement dans le contenu principal.',
			table: { category: 'story' },
		},
		calloutLabel: {
			name: '↳ calloutLabel',
			description: 'Texte affiché dans le callout.',
			if: { arg: 'callout', truthy: true },
			table: { category: 'story' },
		},
		blockLabel: {
			name: 'label',
			description: 'Titre des blocs de contenu supplémentaires. Requis.',
			table: { category: 'inputs (approbation-inbox-detail-main-block)' },
		},
		blockCount: {
			description: 'Nombre de blocs affichés dans le contenu principal.',
			control: { type: 'range', min: 0, max: 5 },
			table: { category: 'story' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [
				ApprobationInboxDetailComponent,
				ApprobationInboxHeaderComponent,
				ApprobationInboxDetailMainBlockComponent,
				ListingComponent,
				ListingItemComponent,
				CalloutComponent,
				StatusBadgeComponent,
				LuUserPictureComponent,
				ButtonComponent,
				IconComponent,
				LuDropdownTriggerDirective,
				DropdownMenuComponent,
				DropdownItemComponent,
				DropdownActionComponent,
			],
		}),
	],
	render: ({ insideDialog, headerContent, titleTrailing, callout, calloutLabel, blockLabel, blockCount, moreActions, illustration, ...args }) => {
		const insideDialogParam = insideDialog ? ` insideDialog` : ``;
		const contentTpl = `
	<lu-approbation-inbox-detail-main-block label="${blockLabel}">
		Dolor sit amet
	</lu-approbation-inbox-detail-main-block>`;
		const calloutTpl = callout
			? `
	<lu-callout state="warning">
		<p>${calloutLabel}</p>
	</lu-callout>`
			: ``;
		const headerContentTpl = headerContent
			? `
		<lu-listing inline divider>
			<lu-listing-item>Lorem ipsum</lu-listing-item>
			<lu-listing-item>Dolor sit amet</lu-listing-item>
		</lu-listing>`
			: ``;
		const titleTrailingTpl = titleTrailing
			? `
		<lu-status-badge approbationInboxDetailTitleTrailing label="Urgent" palette="critical" />`
			: ``;
		const headerIllustrationTpl = illustration
			? `
		<lu-user-picture approbationInboxDetailIllustration />`
			: ``;
		const moreActionsTpl = moreActions
			? `
			<button luButton type="button" [luDropdown]="dropdownOtherOptions">
				<lu-icon icon="menuDots" alt="Other options" />
			</button>
			<ng-template #dropdownOtherOptions>
				<lu-dropdown-menu>
					<lu-dropdown-item><button lu-dropdown-action type="button">Lorem</button></lu-dropdown-item>
					<lu-dropdown-item><button lu-dropdown-action type="button">Ipsum</button></lu-dropdown-item>
					<lu-dropdown-item><button lu-dropdown-action type="button">Dolor</button></lu-dropdown-item>
				</lu-dropdown-menu>
			</ng-template>`
			: ``;
		const headerTpl =
			blockCount != 0
				? `
	<lu-approbation-inbox-detail-header approbationInboxDetailHeader${generateInputs(args, meta.argTypes)}>${headerIllustrationTpl}${titleTrailingTpl}${headerContentTpl}
		<ng-container approbationInboxDetailActions>
			<button luButton type="button">Approve</button>
			<button luButton type="button">Reject</button>${moreActionsTpl}
		</ng-container>
	</lu-approbation-inbox-detail-header>`
				: ``;
		const contentDefaultTpl =
			blockCount != 0
				? `
	<lu-approbation-inbox-detail-main-block label="Approval Process">
		Dolor sit amet
	</lu-approbation-inbox-detail-main-block>`
				: ``;
		return {
			styles: [
				`
/*
Force l'affichage du composant pour le rendre visible dans la documentation
 */
.approbationInbox-detail {
	display: flex !important;
}
				`,
			],
			template: `<lu-approbation-inbox-detail${insideDialogParam}>${headerTpl}${calloutTpl}${contentTpl.repeat(blockCount - 1 < 0 ? 0 : blockCount - 1)}${contentDefaultTpl}
</lu-approbation-inbox-detail>`,
		};
	},
} as Meta;

export default meta;

export const Basic: StoryObj<
	ApprobationInboxHeaderComponent & {
		insideDialog: boolean;
		headerContent: boolean;
		titleTrailing: boolean;
		moreActions: boolean;
		callout: boolean;
		calloutLabel: string;
		blockLabel: string;
		blockCount: number;
		illustration: boolean;
	}
> = {
	args: {
		insideDialog: false,
		label: 'Title',
		illustration: false,
		headerContent: false,
		delegatedBy: '',
		overdue: false,
		titleTrailing: false,
		moreActions: false,
		callout: false,
		calloutLabel: 'Callout feedback description. ',
		blockLabel: 'Title',
		blockCount: 1,
	},
};
