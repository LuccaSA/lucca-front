import { JsonPipe } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { BreadcrumbsComponent, BreadcrumbsLinkDirective } from '@lucca-front/ng/breadcrumbs';
import { ButtonComponent } from '@lucca-front/ng/button';
import { provideCoreSelectCurrentUserId } from '@lucca-front/ng/core-select/user';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { TextInputComponent } from '@lucca-front/ng/forms';
import { HorizontalNavigationComponent, HorizontalNavigationLinkDirective } from '@lucca-front/ng/horizontal-navigation';
import { IconComponent } from '@lucca-front/ng/icon';
import { ImpersonationComponent } from '@lucca-front/ng/impersonation';
import { LinkComponent } from '@lucca-front/ng/link';
import { PageHeaderComponent } from '@lucca-front/ng/page-header';
import { LuTooltipModule } from '@lucca-front/ng/tooltip';
import { applicationConfig, Meta, moduleMetadata } from '@storybook/angular-vite';
import { generateInputs } from '@/helpers/stories';

const me = { id: 66, picture: null, department: { id: 3, name: 'Commercial' }, firstName: 'Pierre', lastName: 'Durand' };

const meta = {
	title: 'Documentation/Structure/PageHeader/Angular/Basic',
	component: PageHeaderComponent,
	argTypes: {
		label: {
			description: 'Titre du composant. [PortalContent]',
			table: { category: 'inputs' },
		},
		description: {
			description: 'Description du composant. [PortalContent]',
			table: { category: 'inputs' },
		},
		container: {
			description: '[v20.1] Applique un container autour du contenu de Page Header.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		sticky: {
			description: '[v21.2] Applique un comportement sticky au Page Header quand celui ci n’est pas géré par le Main Layout',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		divider: {
			description: '[v22.2] Affiche un divider sous le contenu du Page Header. À ne pas combiner avec une navigation horizontale, qui a déjà sa bordure.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		breadcrumbs: {
			description: 'Exemple avec fil d’Ariane.',
			table: { category: 'story' },
		},
		actions: {
			description: 'Exemple avec des actions générales.',
			table: { category: 'story' },
		},
		titleActions: {
			description: 'Exemple avec des actions spécifiques au titre.',
			table: { category: 'story' },
		},
		navigation: {
			description: 'Exemple avec une navigation horizontale.',
			table: { category: 'story' },
		},
		backAction: {
			description: 'Exemple avec une action de retour en arrière.',
			table: { category: 'story' },
		},
		leading: {
			description: 'Ajout d’un slot avant le titre.',
			table: { category: 'story' },
		},
		trailing: {
			if: { arg: 'trailingWithImpersonation', truthy: false },
			description: 'Ajout d’un slot après le titre.',
			table: { category: 'story' },
		},
		trailingWithImpersonation: {
			description: 'Utilisation du slot après le titre pour passer l’impersonation',
			table: { category: 'story' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [
				PageHeaderComponent,
				LinkComponent,
				ButtonComponent,
				IconComponent,
				LuTooltipModule,
				FormFieldComponent,
				TextInputComponent,
				FormsModule,
				HorizontalNavigationComponent,
				HorizontalNavigationLinkDirective,
				BreadcrumbsComponent,
				BreadcrumbsLinkDirective,
				ImpersonationComponent,
				JsonPipe,
			],
		}),

		applicationConfig({
			providers: [provideRouter([{ path: 'iframe.html', redirectTo: '', pathMatch: 'full' }]), provideHttpClient(), provideCoreSelectCurrentUserId(() => 66)],
		}),
	],
	render: (args) => {
		const { breadcrumbs, actions, navigation, backAction, titleActions, leading, trailing, trailingWithImpersonation, ...otherArgs } = args;
		const titleActionsContainer = titleActions
			? `
	<ng-container pageHeaderTitleActions>
		<button type="button" luButton="ghost" luTooltip="Modifier" luTooltipOnlyForDisplay><lu-icon icon="officePen" alt="Modifier" /></button>
		<button type="button" luButton="ghost" luTooltip="Copier" luTooltipOnlyForDisplay><lu-icon icon="fileCopy" alt="Copier" /></button>
		<button type="button" luButton="ghost" luTooltip="Supprimer" luTooltipOnlyForDisplay><lu-icon icon="trashDelete" alt="Supprimer" /></button>
	</ng-container>`
			: ``;
		const backActionContainer = backAction
			? `
	<ng-container pageHeaderBackAction>
		<a href="#" luButton>
			<lu-icon icon="arrowLeft" alt="Retour" />
		</a>
	</ng-container>`
			: ``;
		const navigationContainer = navigation
			? `
	<ng-container pageHeaderNavigation>
		<lu-horizontal-navigation >
			<a *luHorizontalNavigationLink class="horizontalNavigation-list-item-action" href="#" aria-current="page">Page</a>
			<a *luHorizontalNavigationLink class="horizontalNavigation-list-item-action" href="#">Page</a>
			<a *luHorizontalNavigationLink class="horizontalNavigation-list-item-action" href="#">Page</a>
		</lu-horizontal-navigation>
	</ng-container>`
			: ``;
		const actionsContainer = actions
			? `
	<ng-container pageHeaderActions>
		<lu-form-field label="Label" hiddenLabel>
			<lu-text-input
				hasSearchIcon
				type="text"
				placeholder="ex : Mon précieux"
				[(ngModel)]="example"
			></lu-text-input>
		</lu-form-field>
		<button type="button" luButton>Button</button>
		<button type="button" luButton="outlined">Button</button>
		<button type="button" luButton="ghost"><lu-icon icon="menuDots" alt="Voir plus d’options" /></button>
	</ng-container>`
			: ``;
		const breadcrumbsContainer = breadcrumbs
			? `
	<ng-container pageHeaderBreadcrumbs>
		<lu-breadcrumbs>
			<a *luBreadcrumbsLink class="breadcrumbs-list-item-action" routerLink="/" ariaCurrentWhenActive="page">Page 0</a>
			<a *luBreadcrumbsLink class="breadcrumbs-list-item-action" ariaCurrentWhenActive="page" href="#2">Page 1</a>
			<a *luBreadcrumbsLink class="breadcrumbs-list-item-action" aria-current="page">Page 2</a>
		</lu-breadcrumbs>
	</ng-container>`
			: ``;
		const leadingContainer = leading
			? `
	<ng-container pageHeaderLeading>${leading}</ng-container>`
			: ``;
		const trailingContainer =
			trailing || trailingWithImpersonation
				? `
	<ng-container pageHeaderTrailing>
	${trailingWithImpersonation ? `	<lu-impersonation [(selectedUser)]="example" (clear)="example = me" />` : trailing}
	</ng-container>`
				: ``;
		if (breadcrumbsContainer || backActionContainer || leadingContainer || titleActionsContainer || trailingContainer || trailingWithImpersonation || actionsContainer || navigationContainer) {
			return {
				template: `<lu-page-header${generateInputs(otherArgs, meta.argTypes)}>${breadcrumbsContainer}${backActionContainer}${leadingContainer}${titleActionsContainer}${trailingContainer}${actionsContainer}${navigationContainer}
</lu-page-header>`,
				props: {
					example: me,
					me,
				},
			};
		} else {
			return {
				template: `<lu-page-header${generateInputs(otherArgs, meta.argTypes)} />`,
			};
		}
	},
} as Meta;

export default meta;

export const Basic = {
	args: {
		label: 'H1. Page title',
		description: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed ac justo scelerisque, blandit nibh quis, imperdiet justo. Nullam condimentum nulla et neque ultricies bibendum.',
		breadcrumbs: false,
		actions: false,
		titleActions: false,
		navigation: false,
		backAction: false,
		container: false,
		sticky: false,
		divider: false,
		trailingWithImpersonation: false,
		trailing: '',
		leading: '',
	},
};
