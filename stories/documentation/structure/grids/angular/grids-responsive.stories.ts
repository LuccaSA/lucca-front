import { GridColumnComponent, GridComponent } from '@lucca-front/ng/grid';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { cleanupTemplate, generateInputs } from '@/helpers/stories';

const meta = {
	title: 'Documentation/Structure/Grids/Angular/Responsive',
	argTypes: {
		columns: {
			control: {
				type: 'range',
				min: 1,
				max: 12,
			},
			if: { arg: 'mode', truthy: false },
			description: 'Nombre de colonnes de la grille (ignoré si <code>mode</code> est renseigné).',
			table: { category: 'inputs (grid)' },
		},
		container: {
			description: 'Encapsule la grille dans un container : les configurations responsive s’appuient alors sur des container queries plutôt que sur des media queries.',
			table: { category: 'inputs (grid)' },
		},
		responsive: {
			description:
				'Valeurs responsive de <code>row</code>, <code>column</code>, <code>rowspan</code> et <code>colspan</code> par breakpoint de media ou de container (ex. <code>{ colspanAtMediaMinS: 2 }</code>).',
			control: false,
			table: { category: 'inputs (grid-column)', type: { summary: 'ResponsiveConfig<GridColumnResponsive, number>' } },
		},
		responsiveMediaConfig: {
			if: { arg: 'container', eq: false },
			description: '[Story] Configuration <code>responsive</code> de la première colonne, par breakpoint de media.',
			table: { category: 'story' },
		},
		responsiveContainerConfig: {
			if: { arg: 'container', eq: true },
			description: '[Story] Configuration <code>responsive</code> de la première colonne, par breakpoint de container.',
			table: { category: 'story' },
		},
		modeMedia: {
			if: { arg: 'container', eq: false },
			description: 'Valeur de <code>mode</code> : passe la grille en mode <code>auto</code> à partir d’un breakpoint de media.',
			control: {
				type: 'select',
			},
			options: [
				'',
				'autoAtMediaMinXXXS',
				'autoAtMediaMinXXS',
				'autoAtMediaMinXS',
				'autoAtMediaMinS',
				'autoAtMediaMinM',
				'autoAtMediaMinL',
				'autoAtMediaMinXL',
				'autoAtMediaMinXXL',
				'autoAtMediaMinXXXL',
			],
			table: { category: 'story' },
		},
		modeContainer: {
			if: { arg: 'container', eq: true },
			description: 'Valeur de <code>mode</code> : passe la grille en mode <code>auto</code> à partir d’un breakpoint de container.',
			control: {
				type: 'select',
			},
			options: [
				'',
				'autoAtContainerMinXXXS',
				'autoAtContainerMinXXS',
				'autoAtContainerMinXS',
				'autoAtContainerMinS',
				'autoAtContainerMinM',
				'autoAtContainerMinL',
				'autoAtContainerMinXL',
				'autoAtContainerMinXXL',
				'autoAtContainerMinXXXL',
			],
			table: { category: 'inputs (grid)' },
		},
		repeatCols: {
			control: {
				type: 'range',
				min: 0,
				max: 34,
			},
			description: '[Story] Nombre de colonnes supplémentaires affichées.',
			table: { category: 'story' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [GridComponent, GridColumnComponent],
		}),
	],
	render: ({ repeatCols, container, responsiveMediaConfig, responsiveContainerConfig, modeMedia, modeContainer, mode, ...args }) => {
		const content = `col`;
		const cols = `\n <lu-grid-column>${content}</lu-grid-column>`.repeat(repeatCols);
		const modeArg = container ? (!modeContainer ? `` : ` mode="${modeContainer}"`) : !modeMedia ? `` : ` mode="${modeMedia}"`;
		const containerArg = container ? ` container` : ``;
		const responsiveConfig = container ? responsiveContainerConfig : responsiveMediaConfig;
		const responsiveInline = container ? `{ columnAtContainerMinS: 1, rowAtContainerMinS: 1 }` : `{ columnAtMediaMinS: 1, rowAtMediaMinS: 1 }`;

		return {
			styles: [
				`
		.grid-column {
			background-color: var(--palettes-neutral-100);
			padding: var(--pr-t-spacings-50);
			min-block-size: var(--pr-t-spacings-600);
			min-inline-size: var(--pr-t-spacings-600);
			border-radius: var(--pr-t-border-radius-default);
			display: grid;
			place-items: center;
			overflow: hidden;

			&:nth-child(1) {
				background-color: var(--palettes-neutral-700);
				color: var(--palettes-neutral-0);
			}

			&:nth-child(2) {
				background-color: var(--palettes-brand-700);
				color: var(--palettes-neutral-0);
			}
		}
		:host ::ng-deep .grid-containerWrapper {
			overflow: hidden;
			resize: horizontal;
			max-inline-size: 100%;
			min-inline-size: 25rem;
		}
		`,
			],
			template: cleanupTemplate(`${responsiveConfig}
<lu-grid${containerArg}${modeArg}${generateInputs(args, meta.argTypes)}>
	<lu-grid-column [responsive]="responsiveSample">rwd</lu-grid-column>
	<lu-grid-column [responsive]="${responsiveInline}">rwd</lu-grid-column>${cols}
</lu-grid>`),
		};
	},
} as Meta;

export default meta;

export const Basic: StoryObj<
	GridComponent & GridColumnComponent & { modeMedia: boolean; modeContainer: boolean; repeatCols: number; responsiveMediaConfig: string; responsiveContainerConfig: string }
> = {
	args: {
		columns: 6,
		repeatCols: 10,
		container: false,
		responsiveMediaConfig: `@let responsiveSample = {
	colspanAtMediaMinXXS: 3,
	rowAtMediaMinXXS: 2,
	rowspanAtMediaMinXS: 2,
	columnAtMediaMinS: 2,
};`,
		responsiveContainerConfig: `@let responsiveSample = {
	colspanAtContainerMinXXS: 3,
	rowAtContainerMinXXS: 2,
	rowspanAtContainerMinXS: 2,
	columnAtContainerMinS: 2,
};`,
	},
};
