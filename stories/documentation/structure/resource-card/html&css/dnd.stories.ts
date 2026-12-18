import { RESOURCE_CARD_SIZE } from '@lucca-front/ng/resource-card';
import { LuTooltipModule } from '@lucca-front/ng/tooltip';
import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { setStoryOptions } from '@/helpers/stories';

interface ResourceCardHTMLBasicStory {
	action: boolean;
	infos: boolean;
	content: boolean;
	illustration: boolean;
	size: string;
}

export default {
	title: 'Documentation/Structure/Resource Card/HTML&CSS/Drag and drop',
	parameters: {
		docs: {
			description: {
				component:
					'⚠️ Déprécié : remplacer par le composant Card (`<lu-card>`, classe `.card2`) ; plusieurs cartes vont dans un `<lu-card-wrapper>` (`.card2Wrapper`). Le glisser-déposer n’a pas encore d’équivalent : il arrivera bientôt dans Card avec le composant Reorder.',
			},
		},
	},
	argTypes: {
		size: {
			options: setStoryOptions(RESOURCE_CARD_SIZE),
			control: {
				type: 'select',
			},
		},
	},
	decorators: [
		moduleMetadata({
			imports: [LuTooltipModule],
		}),
	],
} as Meta;

function getTemplate(args: ResourceCardHTMLBasicStory) {
	const actionTpl = args.action
		? `
				<div class="resourceCard-layout-after">
					<button type="button" class="button">Lorem ipsum</button>
				</div>`
		: ``;
	const beforeTpl = args.illustration
		? `
					<div class="resourceCard-layout-before-illustration">
						<div class="pr-u-inlineSize100% pr-u-blockSize100% pr-u-borderRadiusDefault" style="background-color: var(--palettes-lavender-100)"></div>
					</div>`
		: ``;
	const descriptionContentTpl = args.content
		? `
				<div class="resourceCard-layout-content">
					Lorem <a href="#" class="link">ipsum</a> dolor sit amet, consectetur adipiscing elit, sed do.
				</div>`
		: ``;
	const infosTpl = args.infos
		? `
					<div class="resourceCard-layout-header-infos">
						<span class="statusBadge">Status badge</span>
						<span class="statusBadge">Status badge</span>
					</div>`
		: ``;
	const sizeAttr = args.size ? ` mod-S` : ``;
	const cards = `
		<section class="resourceCard${sizeAttr}" #resourceCard1>
			<div class="resourceCard-layout">
				<div class="resourceCard-layout-before">
					<button type="button" class="button resourceCard-layout-before-button" aria-expanded="false" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowLeft Alt+ArrowDown Alt+ArrowRight">
						<span aria-hidden="true" class="lucca-icon icon-dotsDrag"></span>
						<span class="pr-u-mask">Déplacer « Lorem ipsum dolor »</span>
					</button>${beforeTpl}
				</div>
				<header class="resourceCard-layout-header">
					<h3 class="resourceCard-layout-header-title">
						<a href="#" luTooltip luTooltipWhenEllipsis [luTooltipAnchor]="resourceCard1" class="resourceCard-layout-header-title-action">Lorem ipsum dolor</a>
					</h3>${infosTpl}
				</header>${descriptionContentTpl}${actionTpl}
			</div>
		</section>
		<section class="resourceCard${sizeAttr} cdk-drag-preview" #resourceCard1>
			<div class="resourceCard-layout">
				<div class="resourceCard-layout-before">
					<button type="button" class="button resourceCard-layout-before-button" aria-expanded="false" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowLeft Alt+ArrowDown Alt+ArrowRight">
						<span aria-hidden="true" class="lucca-icon icon-dotsDrag"></span>
						<span class="pr-u-mask">Déplacer « Lorem ipsum dolor »</span>
					</button>${beforeTpl}
				</div>
				<header class="resourceCard-layout-header">
					<h3 class="resourceCard-layout-header-title">
						<a href="#" luTooltip luTooltipWhenEllipsis [luTooltipAnchor]="resourceCard1" class="resourceCard-layout-header-title-action">Lorem ipsum dolor</a>
					</h3>${infosTpl}
				</header>${descriptionContentTpl}${actionTpl}
			</div>
		</section>
		<section class="resourceCard${sizeAttr} cdk-drag-placeholder" #resourceCard1>
			<div class="resourceCard-layout">
				<div class="resourceCard-layout-before">
					<button type="button" class="button resourceCard-layout-before-button" aria-expanded="false" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowLeft Alt+ArrowDown Alt+ArrowRight">
						<span aria-hidden="true" class="lucca-icon icon-dotsDrag"></span>
						<span class="pr-u-mask">Déplacer « Lorem ipsum dolor »</span>
					</button>${beforeTpl}
				</div>
				<header class="resourceCard-layout-header">
					<h3 class="resourceCard-layout-header-title">
						<a href="#" luTooltip luTooltipWhenEllipsis [luTooltipAnchor]="resourceCard1" class="resourceCard-layout-header-title-action">Lorem ipsum dolor</a>
					</h3>${infosTpl}
				</header>${descriptionContentTpl}${actionTpl}
			</div>
		</section>`;

	return `<div class="resourceCardWrapper">${cards}</div>`;
}

const Template = (args: ResourceCardHTMLBasicStory) => ({
	props: args,
	template: getTemplate(args),
});

export const Basic: StoryObj<ResourceCardHTMLBasicStory> = {
	name: 'Reorder',
	args: {
		size: '',
		infos: false,
		content: false,
		illustration: false,
		action: false,
	},
	render: Template,
};
