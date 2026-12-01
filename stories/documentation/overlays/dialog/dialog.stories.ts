import { intlArgType, setStoryOptions } from '@/helpers/stories';

import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { ButtonComponent } from '@lucca-front/ng/button';
import {
	configureLuDialog,
	DIALOG_FANCY_ILLUSTRATION,
	DialogCloseDirective,
	DialogComponent,
	DialogContentComponent,
	DialogDismissDirective,
	DialogFooterComponent,
	DialogHeaderAction,
	DialogHeaderComponent,
	DialogHeaderSubtitle,
	DialogOpenDirective,
	LuDialogConfig,
	luDialogHeaderTranslations,
} from '@lucca-front/ng/dialog';
import { FormComponent } from '@lucca-front/ng/form';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { CheckboxInputComponent, TextInputComponent } from '@lucca-front/ng/forms';
import { HorizontalNavigationComponent, HorizontalNavigationTabComponent } from '@lucca-front/ng/horizontal-navigation';
import { IconComponent } from '@lucca-front/ng/icon';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

export default {
	title: 'Documentation/Overlays/Dialog/Angular',
	decorators: [
		applicationConfig({
			providers: [configureLuDialog()],
		}),
		moduleMetadata({
			imports: [
				ButtonComponent,
				DialogOpenDirective,
				DialogHeaderComponent,
				DialogFooterComponent,
				CheckboxInputComponent,
				DialogContentComponent,
				DialogComponent,
				DialogCloseDirective,
				DialogDismissDirective,
				FormFieldComponent,
				TextInputComponent,
				IconComponent,
				DialogHeaderAction,
				DialogHeaderSubtitle,
				FormComponent,
				HorizontalNavigationComponent,
				HorizontalNavigationTabComponent,
			],
		}),
	],
	render: (args) => {
		const fancyIllustrationParam = args['fancyIllustration'] ? ` fancyIllustration="${args['fancyIllustration']}"` : ``;
		const stackedParam = args['stacked'] ? ` stacked` : ``;
		return {
			props: {
				config: args,
			},
			template: `<!-- config: ${JSON.stringify(args)} -->

<button luButton [luDialogOpen]="dialogTpl" [luDialogConfig]="config">Open Template-driven Dialog</button>

<ng-template #dialogTpl>
	<lu-dialog #dialog${fancyIllustrationParam}${stackedParam}>
		<lu-dialog-header>
			<h1>Template driven header</h1>
			<p dialogHeaderSubtitle>Subtitle</p>
			<p dialogHeaderContent>You can also add more content in header</p>
		</lu-dialog-header>

		<lu-dialog-content>Template-driven content</lu-dialog-content>

		<lu-dialog-footer>
			<div class="footer-actions">
				<button type="button" luButton luDialogClose>Confirm</button>
				<button type="button" luButton="ghost" luDialogDismiss>Cancel</button>
			</div>
		</lu-dialog-footer>
	</lu-dialog>
</ng-template>`,
		};
	},
	argTypes: {
		mode: {
			options: ['default', 'drawer', 'drawer-from-bottom', 'sheet', 'fancy'],
			control: {
				type: 'select',
			},
			description: 'Permet d’afficher la fenêtre de dialogue en mode drawer, drawer depuis le bas, sheet ou fancy.',
			table: { category: 'inputs (luDialogConfig)', defaultValue: { summary: 'default' } },
		},
		autoFocus: {
			options: ['first-tabbable', 'first-input'],
			description: 'Définit quel élément doit recevoir le focus lorsque la fenêtre de dialogue s’ouvre. Peut aussi être un sélecteur CSS.',
			control: {
				type: 'select',
			},
			table: { category: 'inputs (luDialogConfig)', defaultValue: { summary: 'first-tabbable' } },
		},
		size: {
			options: ['fitContent', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'maxContent', 'fullScreen'],
			control: {
				type: 'select',
			},
			description: 'Largeur de la fenêtre de dialogue.',
			table: { category: 'inputs (luDialogConfig)', defaultValue: { summary: 'M' } },
		},
		panelClasses: {
			description: 'Permet d’ajouter des classes CSS à la racine de la fenêtre de dialogue.',
			table: { category: 'inputs (luDialogConfig)' },
		},
		alert: {
			description:
				'Transforme la fenêtre de dialogue en alerte en obligeant l’utilisateur à faire un choix. L’utilisateur ne peut alors plus la fermer en cliquant sur le backdrop ou en appuyant sur la touche Échap.',
			table: { category: 'inputs (luDialogConfig)', defaultValue: { summary: 'false' } },
		},
		modal: {
			control: {
				type: 'boolean',
			},
			description: 'Affiche un backdrop et rend la fenêtre de dialogue modale.',
			table: { category: 'inputs (luDialogConfig)', defaultValue: { summary: 'true' } },
		},
		ariaLabel: {
			control: {
				type: 'text',
			},
			description: 'Nom accessible de la fenêtre de dialogue, à renseigner en l’absence de `lu-dialog-header` (remplace `aria-labelledby` par `aria-label`).',
			table: { category: 'inputs (luDialogConfig)' },
		},
		canDismiss: {
			control: false,
			description:
				'Fonction appelée avant la fermeture par annulation (Échap, backdrop, bouton de fermeture) : la fenêtre n’est fermée que si elle renvoie `true` (ou un `Observable<boolean>` qui émet `true`).',
			table: { category: 'inputs (luDialogConfig)', type: { summary: '() => boolean | Observable<boolean>' } },
		},
		fancyIllustration: {
			options: setStoryOptions(DIALOG_FANCY_ILLUSTRATION),
			control: {
				type: 'select',
			},
			if: { arg: 'mode', eq: 'fancy' },
			description: 'Modifie l’illustration affichée dans la Fancy dialog.',
			table: { category: 'inputs' },
		},
		fancyIllustrationUrl: {
			if: { arg: 'mode', eq: 'fancy' },
			description: 'Surcharge l’illustration avec une URL personnalisée.',
			table: { category: 'inputs' },
		},
		surfaceDefault: {
			control: {
				type: 'boolean',
			},
			description: 'Applique le fond de surface neutre (`--pr-t-elevation-surface-default`) au contenu de la fenêtre de dialogue.',
			table: { category: 'inputs (luDialogConfig)', defaultValue: { summary: 'false' } },
		},
		stacked: {
			control: {
				type: 'boolean',
			},
			description: 'Indique que la fenêtre de dialogue peut être empilée sur une autre : les fenêtres sous-jacentes sont alors décalées visuellement (voir la story Multiple).',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		intl: intlArgType(luDialogHeaderTranslations, 'LuDialogHeaderTranslations', 'lu-dialog-header'),
	},
} as Meta;

export const Basic: StoryObj = {
	args: {
		size: 'M',
		alert: false,
		mode: 'default',
		panelClasses: [],
		surfaceDefault: false,
	},
};

export const Focus: StoryObj = {
	render: (args) => {
		return {
			props: {
				config: args,
			},
			template: `<!-- config: ${JSON.stringify(args)} -->

<button luButton [luDialogOpen]="dialogTpl" [luDialogConfig]="config">Open Template-driven Dialog</button>

<ng-template #dialogTpl>
	<lu-dialog #dialog>
		<lu-dialog-header>Template driven header</lu-dialog-header>

		<lu-dialog-content>
			<lu-form-field label="Example input">
				<lu-text-input [value]="example" placeholder="This will be focused if autoFocus is set to first-input" />
			</lu-form-field>
		</lu-dialog-content>

		<lu-dialog-footer>
			<div class="footer-actions">
				<button type="button" luButton luDialogClose>Confirm</button>
				<button type="button" luButton="ghost" luDialogDismiss>Cancel</button>
			</div>
		</lu-dialog-footer>
	</lu-dialog>
</ng-template>`,
		};
	},
	args: {
		size: 'S',
		alert: false,
		mode: 'default',
		autoFocus: 'first-tabbable',
	},
};

@Component({
	selector: 'dialog-with-form-story',
	imports: [
		ButtonComponent,
		DialogOpenDirective,
		DialogComponent,
		DialogHeaderComponent,
		DialogContentComponent,
		DialogFooterComponent,
		DialogCloseDirective,
		DialogDismissDirective,
		FormFieldComponent,
		TextInputComponent,
		FormComponent,
		FormField,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button luButton [luDialogOpen]="dialogTpl" [luDialogConfig]="config()">Open Template-driven Dialog with Form inside</button>

		<ng-template #dialogTpl>
			<lu-dialog #dialog>
				<form luForm>
					<lu-dialog-header><h1>Template driven header</h1></lu-dialog-header>

					<lu-dialog-content>
						<lu-form-field label="Example input">
							<lu-text-input [formField]="form.example" placeholder="This will be focused if autoFocus is set to first-input" />
						</lu-form-field>
					</lu-dialog-content>

					<lu-dialog-footer>
						<div class="footer-actions">
							<button type="submit" luButton luDialogClose>Submit</button>
							<button type="button" luButton="ghost" luDialogDismiss>Cancel</button>
						</div>
					</lu-dialog-footer>
				</form>
			</lu-dialog>
		</ng-template>
	`,
})
class DialogWithFormStoryComponent {
	readonly config = input<LuDialogConfig<unknown>>();

	readonly model = signal({ example: '' });
	readonly form = form(this.model, (p) => {
		required(p.example);
	});
}

export const WithForm: StoryObj = {
	render: (args) => {
		return {
			props: {
				config: args,
			},
			moduleMetadata: {
				imports: [DialogWithFormStoryComponent],
			},
			template: `<!-- config: ${JSON.stringify(args)} -->

<dialog-with-form-story [config]="config" />`,
		};
	},
	args: {
		size: 'S',
		alert: false,
		mode: 'default',
		autoFocus: 'first-tabbable',
	},
};

export const WithAction: StoryObj = {
	render: (args) => {
		return {
			props: {
				config: args,
			},
			template: `
<button luButton [luDialogOpen]="dialogTpl" [luDialogConfig]="config">Open Template-driven Dialog with action</button>

<ng-template #dialogTpl>
	<lu-dialog #dialog>
		<lu-dialog-header>
			Template driven header
			<ng-container dialogHeaderAction>
				<button luButton="ghost" size="S"><lu-icon icon="menuDots" alt="More options" /></button>
			</ng-container>
		</lu-dialog-header>

		<lu-dialog-content>Template-driven content</lu-dialog-content>

		<lu-dialog-footer>
			<div class="footer-actions">
				<button type="button" luButton luDialogClose>Confirm</button>
				<button type="button" luButton="ghost" luDialogDismiss>Cancel</button>
			</div>
		</lu-dialog-footer>
	</lu-dialog>
</ng-template>`,
		};
	},
	args: {
		size: 'S',
		alert: false,
		mode: 'default',
	},
};

export const Fancy: StoryObj = {
	argTypes: {
		mode: { table: { disable: true } },
		alert: { table: { disable: true } },
		autoFocus: { table: { disable: true } },
		panelClasses: { table: { disable: true } },
		size: { table: { disable: true } },
		surfaceDefault: { table: { disable: true } },
		modal: { table: { disable: true } },
		ariaLabel: { table: { disable: true } },
		canDismiss: { table: { disable: true } },
		stacked: { table: { disable: true } },
		palette: {
			options: ['product', 'pagga', 'poplee', 'coreHR', 'timmi', 'cleemy', 'cc', 'brand'],
			control: {
				type: 'select',
			},
			description: 'Applique une palette de couleurs à la fenêtre de dialogue (classe `palette-*` posée sur `lu-dialog`).',
			table: { category: 'story' },
		},
		fancyIllustration: {
			options: setStoryOptions(DIALOG_FANCY_ILLUSTRATION),
			control: {
				type: 'select',
			},
			if: { arg: 'mode', eq: 'fancy' },
			description: 'Modifie l’illustration affichée dans la Fancy dialog.',
			table: { category: 'inputs' },
		},
		fancyIllustrationUrl: {
			if: { arg: 'mode', eq: 'fancy' },
			description: 'Surcharge l’illustration avec une URL personnalisée.',
			table: { category: 'inputs' },
		},
	},
	render: (args) => {
		const fancyIllustrationParam = args['fancyIllustration'] ? ` fancyIllustration="${args['fancyIllustration']}"` : ``;
		const fancyIllustrationURLParam = args['fancyIllustrationUrl'] ? ` fancyIllustrationUrl="${args['fancyIllustrationUrl']}"` : ``;
		const paletteParam = args['palette'] !== 'product' ? ` class="palette-${args['palette']}"` : ``;
		return {
			props: {
				config: args,
			},
			template: `<button luButton [luDialogOpen]="dialogTpl" [luDialogConfig]="{mode: 'fancy'}">Open Template-driven Fancy Dialog</button>

<ng-template #dialogTpl>
	<lu-dialog #dialog${fancyIllustrationParam}${fancyIllustrationURLParam}${paletteParam}>
		<lu-dialog-header>
			<h1>Félicitations, votre souscription est terminée</h1>
		</lu-dialog-header>
		<lu-dialog-content>Votre contrat signé vous a été envoyé par email.</lu-dialog-content>
		<lu-dialog-footer>
			<div class="footer-actions">
				<button type="button" luButton="outlined" luDialogClose>Fermer</button>
			</div>
		</lu-dialog-footer>
	</lu-dialog>
</ng-template>`,
		};
	},
	args: {
		mode: 'fancy',
		fancyIllustration: 'install',
		fancyIllustrationUrl: '',
	},
};

export const WithTabs: StoryObj = {
	render: (args) => {
		return {
			props: {
				config: args,
			},
			template: `
<button luButton [luDialogOpen]="dialogTpl" [luDialogConfig]="config">Open Template-driven Dialog with tabs</button>

<ng-template #dialogTpl>
	<lu-dialog #dialog>
		<lu-dialog-header>
			<h1>Title</h1>
		</lu-dialog-header>

		<lu-horizontal-navigation>
			<lu-horizontal-navigation-tab label="Tab 1">
				<lu-dialog-content>
					Content 1
				</lu-dialog-content>
			</lu-horizontal-navigation-tab>
			<lu-horizontal-navigation-tab label="Tab 2">
				<lu-dialog-content>
					Content 2
				</lu-dialog-content>
			</lu-horizontal-navigation-tab>
			<lu-horizontal-navigation-tab label="Tab 3">
				<lu-dialog-content>
					Content 3
				</lu-dialog-content>
			</lu-horizontal-navigation-tab>
		</lu-horizontal-navigation>

		<lu-dialog-footer>
			<div class="footer-actions">
				<button type="button" luButton luDialogClose>Confirm</button>
				<button type="button" luButton="ghost" luDialogDismiss>Cancel</button>
			</div>
		</lu-dialog-footer>
	</lu-dialog>
</ng-template>`,
		};
	},
	args: {
		size: 'S',
		alert: false,
		mode: 'default',
	},
};
