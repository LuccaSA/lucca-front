import type { ArgTypesEnhancer } from 'storybook/internal/types';
import type { Plugin } from 'vite';

/**
 * Order of the Controls table categories: inputs, models, attributes, the story's own controls, outputs, translations, then deprecated.
 * Matched on the first word, so `inputs (listing-item)` follows `inputs`: categories are grouped by type, the component's own one first.
 * Unknown categories (`lu-card-wrapper`…) go right after `story`.
 */
const CATEGORY_ORDER = ['inputs', 'models', 'attributes', 'story', '*', 'outputs', 'translations', 'deprecated'];

/**
 * zeroheight embeds the story alone and draws its own Controls table from the story's argTypes, in their declaration order.
 * This argTypes enhancer sorts them by category, so the stories do not have to declare them in that order.
 * Uncategorized argTypes stay first, where they are easy to spot.
 */
export const sortArgTypesByCategory: ArgTypesEnhancer = ({ argTypes }) => {
	const rank = (category: string | undefined) => {
		if (!category) {
			return -1;
		}
		const index = CATEGORY_ORDER.indexOf(category.split(' ')[0]);
		return (index === -1 ? CATEGORY_ORDER.indexOf('*') : index) + (category.includes(' (') ? 0.5 : 0);
	};
	// Array sort is stable: within a category, the story's order is kept.
	return Object.fromEntries(Object.entries(argTypes).sort(([, a], [, b]) => rank(a.table?.category) - rank(b.table?.category)));
};

/**
 * The Docs page builds its table from the docgen rows first, then the story's ones: a story with a `component` cannot place its own rows
 * between the docgen ones. Storybook offers no option to sort categories, so this Vite plugin patches `groupRows` in `@storybook/addon-docs/blocks`.
 * The Controls panel of the canvas view ships prebuilt in the manager and keeps Storybook's order.
 */
const sortCategories = `function __lfSortCategories(categories) {
	const order = ${JSON.stringify(CATEGORY_ORDER)};
	const rank = (category) => {
		const index = order.indexOf(category.split(' ')[0]);
		return (index === -1 ? order.indexOf('*') : index) + (category.includes(' (') ? 0.5 : 0);
	};
	return [...categories].sort((a, b) => rank(a) - rank(b));
}
`;

const TARGET = 'Object.keys(sections.sections).reduce(';
const BLOCKS = /[\\/]@storybook[\\/]addon-docs[\\/]dist[\\/]blocks\.js$/;

export function argTypesCategoryOrder(): Plugin {
	return {
		name: 'lucca-front:argtypes-category-order',
		transform(code, id) {
			if (!BLOCKS.test(id.split('?')[0])) {
				return null;
			}
			if (!code.includes(TARGET)) {
				// Fail loudly: after a Storybook upgrade, the categories would silently fall back to Storybook's order.
				this.error(`argtypes-category-order: "${TARGET}" not found in ${id}, update the plugin to the new groupRows code.`);
			}
			return { code: sortCategories + code.replace(TARGET, `__lfSortCategories(${TARGET.replace('.reduce(', '')}).reduce(`), map: null };
		},
	};
}
