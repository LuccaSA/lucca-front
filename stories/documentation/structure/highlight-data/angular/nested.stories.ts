import { HighlightDataComponent } from '@lucca-front/ng/highlight-data';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';

export default {
	title: 'Documentation/Structure/Highlight data/Angular/Nested',
	component: HighlightDataComponent,
	decorators: [
		moduleMetadata({
			imports: [HighlightDataComponent],
		}),
	],
	render: () => ({
		template: `<lu-highlight-data [value]="figures" bubble="1" theme="light" />
<ng-template #figures>
	<div class="pr-u-displayFlex pr-u-gap100 pr-u-alignItemsCenter">
		<lu-highlight-data class="pr-u-flexGrow1" heading="Before" value="150 €" size="XS" nested />
		<lu-highlight-data class="pr-u-flexGrow1" heading="After" value="350 €" size="XS" nested />
	</div>
</ng-template>`,
	}),
} as Meta;

export const Nested: StoryObj<HighlightDataComponent> = {};
