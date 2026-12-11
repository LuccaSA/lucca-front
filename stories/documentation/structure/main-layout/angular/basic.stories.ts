import { PaletteArgType } from '@/helpers/common-arg-types';
import { setStoryOptions } from '@/helpers/stories';
import { AppLayoutComponent } from '@lucca-front/ng/app-layout';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MAIN_LAYOUT_ILLUSTRATION_END_START, MAIN_LAYOUT_ILLUSTRATION_START_END, MainLayoutBlockComponent, MainLayoutComponent } from '@lucca-front/ng/main-layout';

import { PALETTE, PRODUCT_PALETTE } from '@lucca/prisme/core';
import { Meta, moduleMetadata } from '@storybook/angular-vite';

interface MainLayoutAngularBasicStory {
	header: boolean;
	footer: boolean;
	headerSticky: boolean;
	footerSticky: boolean;
	sidebar: boolean;
	overflow: boolean;
	repeatContent: number;
	repeatOverflow: number;
	bubblesStartEnd: 1 | 2 | 3 | null;
	bubblesEndStart: 1 | 2 | 3 | null;
	illustrationStartEnd: string;
	illustrationEndStart: string;
	palette: string;
	responsive: 'wideM' | '';
	contentZone: boolean;
	sidebarZone: boolean;
}

export default {
	title: 'Documentation/Structure/Main Layout/Angular/Basic',
	argTypes: {
		header: {
			description: '[Story] Présente un exemple de structure avec header.',
			table: { category: 'story' },
		},
		headerSticky: {
			name: '↳ headerSticky',
			if: { arg: 'header', truthy: true },
			description: 'Conserve le header visible en haut du layout.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		footer: {
			description: '[Story] Présente un exemple de structure avec footer.',
			table: { category: 'story' },
		},
		footerSticky: {
			name: '↳ footerSticky',
			if: { arg: 'footer', truthy: true },
			description: 'Conserve le footer visible en bas du layout.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		sidebar: {
			description: '[Story] Présente un exemple de structure avec un panneau latéral.',
			table: { category: 'story' },
		},
		repeatContent: {
			control: { type: 'range', min: 1, max: 10 },
			description: '[Story] Modifie le nombre d’éléments <lu-main-layout-block>',
			table: { category: 'story' },
		},
		overflow: {
			description: 'Permet de rendre un élément <lu-main-layout-block> scrollable horizontalement tout en conservant le comportement du reste du layout.',
			table: { category: 'inputs (main-layout-block)', defaultValue: { summary: 'false' } },
		},
		repeatOverflow: {
			name: '↳ repeatOverflow',
			control: { type: 'range', min: 1, max: 10 },
			if: { arg: 'overflow', truthy: true },
			description: '[Story] Modifie la longueur du contenu qui déborde.',
			table: { category: 'story' },
		},
		bubblesStartEnd: {
			options: [null, 1, 2, 3],
			control: {
				type: 'select',
			},
			description: 'Affiche des bulles décoratives dans le coin supérieur gauche.',
			table: { category: 'inputs', defaultValue: { summary: 'null' } },
		},
		bubblesEndStart: {
			options: [null, 1, 2, 3],
			control: {
				type: 'select',
			},
			if: { arg: 'sidebar', truthy: false },
			description: 'Affiche des bulles décoratives dans le coin inférieur droit.',
			table: { category: 'inputs', defaultValue: { summary: 'null' } },
		},
		illustrationStartEnd: {
			options: setStoryOptions(MAIN_LAYOUT_ILLUSTRATION_START_END),
			control: {
				type: 'select',
			},
			description: 'Affiche une illustration dans le coin supérieur gauche.',
			table: { category: 'inputs', defaultValue: { summary: 'null' } },
		},
		illustrationEndStart: {
			options: setStoryOptions(MAIN_LAYOUT_ILLUSTRATION_END_START),
			control: {
				type: 'select',
			},
			if: { arg: 'sidebar', truthy: false },
			description: 'Affiche une illustration dans le coin inférieur droit.',
			table: { category: 'inputs', defaultValue: { summary: 'null' } },
		},
		palette: {
			...PaletteArgType,
			// Product palettes are not part of the `Palette` type but are supported by the main layout styles
			options: setStoryOptions([...PALETTE, ...PRODUCT_PALETTE]),
			description: 'Applique une palette de couleurs au layout.',
			table: { category: 'inputs' },
		},
		responsive: {
			options: ['', 'wideM'],
			control: {
				type: 'select',
			},
			description: 'Modifie le comportement responsive du layout.',
			table: { category: 'inputs', defaultValue: { summary: 'null' } },
		},
		sidebarZone: {
			name: '↳ sidebarZone',
			if: { arg: 'sidebar', truthy: true },
			description:
				'Déclare le panneau latéral comme zone (`container-name: zone`, `container-type: inline-size`) et lui donne une largeur de 20rem quand le layout est en ligne (`--components-mainLayout-sidebar-inlineSizeWide`).',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		contentZone: {
			description:
				'Déclare le contenu comme zone (`container-name: zone`, `container-type: inline-size`) : les composants dont l’application appelle la mixin `responsive` suivent sa largeur plutôt que celle de l’écran.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [MainLayoutComponent, AppLayoutComponent, MainLayoutBlockComponent, ContainerComponent],
		}),
	],
	render: (args: MainLayoutAngularBasicStory) => {
		const headerContainer = args.header
			? `
		<ng-container mainLayoutHeader>
			<lu-container>
				<div class="fakeContent">header</div>
			</lu-container>
		</ng-container>`
			: ``;
		const footerContainer = args.footer
			? `
		<ng-container mainLayoutFooter>
			<lu-container>
				<div class="fakeContent">footer</div>
			</lu-container>
		</ng-container>`
			: ``;
		const headerStickyParam = args.headerSticky ? ` headerSticky` : ``;
		const footerStickyParam = args.footerSticky ? ` footerSticky` : ``;
		const bubblesStartEndParam =
			args.bubblesStartEnd && !(args.bubblesStartEnd === 1 && args.illustrationStartEnd) ? (args.bubblesStartEnd === 1 ? ` bubblesStartEnd` : ` bubblesStartEnd="${args.bubblesStartEnd}"`) : ``;
		const bubblesEndStartParam =
			args.bubblesEndStart && !(args.bubblesEndStart === 1 && args.illustrationEndStart) ? (args.bubblesEndStart === 1 ? ` bubblesEndStart` : ` bubblesEndStart="${args.bubblesEndStart}"`) : ``;
		const illustrationStartEndParam = args.illustrationStartEnd ? ` illustrationStartEnd="${args.illustrationStartEnd}"` : ``;
		const illustrationEndStartParam = args.illustrationEndStart ? ` illustrationEndStart="${args.illustrationEndStart}"` : ``;
		const paletteParam = args.palette ? ` palette="${args.palette}"` : ``;
		const responsiveParam = args.responsive ? ` responsive="${args.responsive}"` : ``;
		const contentZoneParam = args.contentZone ? ` contentZone` : ``;
		const sidebarZoneParam = args.sidebar && args.sidebarZone ? ` sidebarZone` : ``;
		const sidebarContainer = args.sidebar
			? `
		<ng-container mainLayoutSidebar>sidebar</ng-container>`
			: ``;
		const template = `
		<lu-main-layout-block>
			<lu-container>
				<div class="fakeContent">content</div>
			</lu-container>
		</lu-main-layout-block>`;
		const contentOverflow = `
					content overflowing`;
		let overflow = ``;
		for (let i = 1; i <= args.repeatOverflow; i++) {
			overflow = overflow + contentOverflow;
		}
		const templateOverflow = `
		<lu-main-layout-block overflow>
			<lu-container>
				<div class="fakeContent">${overflow}
				</div>
			</lu-container>
		</lu-main-layout-block>`;
		let content = ``;
		for (let i = 1; i <= args.repeatContent; i++) {
			if (i === args.repeatContent && args.overflow) {
				content = content + templateOverflow;
			} else {
				content = content + template;
			}
		}

		return {
			styles: [
				`
	@layer components {
	:host {
		.mainLayout {
			resize: vertical;
			overflow: hidden;
			min-block-size: 296px;
		}

		.mainLayout-sidebar {
			background-color: var(--palettes-neutral-50);
			align-items: center;
			justify-content: center;
			display: flex;
			flex-direction: column;
			color: var(--palettes-brand-700);
			font-family: monospace;

			&:not(:empty) {
				padding: var(--pr-t-spacings-150);
			}
		}

		.mainLayout-content-inside {
			gap: var(--pr-t-spacings-100);
		}

		.container {
			--commons-container-maxWidth: 50rem;
		}

		.fakeContent {
			background-color: var(--pr-t-elevation-surface-raised);
			border: 1px solid var(--palettes-neutral-50);
			padding: var(--pr-t-spacings-150);
			align-items: center;
			justify-content: center;
			display: flex;
			flex-direction: column;
			color: var(--palettes-brand-700);
			font-family: monospace;
			white-space: nowrap;
		}
	}
}
				`,
			],
			template: `
	<lu-main-layout${headerStickyParam}${footerStickyParam}${bubblesStartEndParam}${bubblesEndStartParam}${illustrationStartEndParam}${illustrationEndStartParam}${paletteParam}${responsiveParam}${contentZoneParam}${sidebarZoneParam}>${sidebarContainer}${headerContainer}
		${content}
		${footerContainer}
	</lu-main-layout>`,
		};
	},
} as Meta<MainLayoutAngularBasicStory>;

export const Basic = {
	args: {
		header: true,
		headerSticky: false,
		footer: true,
		footerSticky: false,
		sidebar: false,
		overflow: false,
		repeatOverflow: 5,
		repeatContent: 1,
		bubblesStartEnd: null,
		bubblesEndStart: null,
		illustrationStartEnd: '',
		illustrationEndStart: '',
		palette: '',
		responsive: '',
		contentZone: false,
		sidebarZone: false,
	},
};
