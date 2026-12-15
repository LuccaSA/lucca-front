import { Meta } from '@storybook/angular-vite';

const handle = (title: string) => `<div class="card2-handle">
				<button type="button" class="button mod-ghost mod-S mod-onlyIcon" aria-expanded="false" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowLeft Alt+ArrowDown Alt+ArrowRight Alt+Home Alt+PageUp Alt+End Alt+PageDown">
					<span aria-hidden="true" class="lucca-icon icon-dotsDrag"></span>
					<span class="pr-u-mask">Déplacer « ${title} »</span>
				</button>
			</div>`;

const card = (title: string, state = '') => `<div class="card2${state}" role="listitem">
			${handle(title)}
			<h3 class="card2-heading"><a href="#" class="card2-heading-action">${title}</a></h3>
			<div class="card2-content">Card content</div>
		</div>`;

/**
 * Markup of draggable cards, as `lu-card` renders it: the handle, then a card being dragged (`cdk-drag-preview`) and the spot it leaves (`cdk-drag-placeholder`)
 */
export default {
	title: 'Documentation/Structure/Card2/HTML&CSS/Drag and drop',
	argTypes: {},
	render: () => {
		return {
			template: `<div class="card2Wrapper">
	<div class="card2Wrapper-list" role="list">
		${card('Title')}
		${card('Title 2', ' cdk-drag-preview')}
		${card('Title 3', ' cdk-drag-placeholder')}
	</div>
</div>`,
		};
	},
} as Meta;

export const Basic = {};
