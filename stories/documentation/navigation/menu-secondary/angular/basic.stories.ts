import { NavSideComponent, NavSideGroupComponent, NavSideItemComponent, NavSideLinkComponent } from '@lucca-front/ng/nav-side';
import { NewBadgeComponent } from '@lucca-front/ng/new-badge';
import { NumericBadgeComponent } from '@lucca-front/ng/numeric-badge';
import { Meta, moduleMetadata } from '@storybook/angular-vite';
import { cleanupTemplate } from '@/helpers/stories';

interface NavSideBasicStory {
	label: string;
	compact: boolean;
	banner: boolean;
	loading: boolean;
	mobileOpen: boolean;
	mobileOpenChange: (value: boolean) => void;
}

export default {
	title: 'Documentation/Navigation/Menu Secondary/Angular/Basic',
	argTypes: {
		label: {
			control: 'text',
			description: 'Nom accessible de la navigation.',
			table: { category: 'inputs' },
		},
		compact: {
			control: 'boolean',
			description: 'Affiche la navigation en vue compacte.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		banner: {
			control: 'boolean',
			description: 'Place la navigation sous la bannière Lucca.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		loading: {
			control: 'boolean',
			description: 'Affiche des placeholders de chargement après les éléments.',
			table: { category: 'inputs', defaultValue: { summary: 'false' } },
		},
		mobileOpen: {
			control: 'boolean',
			description: 'Déplie la navigation sur mobile.',
			table: { category: 'models', defaultValue: { summary: 'false' } },
		},
		mobileOpenChange: {
			description: 'Événement déclenché lorsque la navigation est dépliée ou repliée sur mobile.',
			action: 'mobileOpenChange',
			control: false,
			table: { category: 'outputs', type: { summary: 'boolean' } },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [NavSideComponent, NavSideItemComponent, NavSideGroupComponent, NavSideLinkComponent, NumericBadgeComponent, NewBadgeComponent],
		}),
	],
	render: (args: NavSideBasicStory) => {
		return {
			props: args,
			styles: [':host ::ng-deep .navSide { position: relative; min-block-size: 500px; }'],
			template:
				cleanupTemplate(`<lu-nav-side label="${args.label}"${args.compact ? ' compact' : ''}${args.banner ? ' banner' : ''}${args.loading ? ' loading' : ''} [(mobileOpen)]="mobileOpen" (mobileOpenChange)="mobileOpenChange($event)">
	<lu-nav-side-group label="Section 1" icon="heart">
		<lu-nav-side-item><a luNavSideLink href="#">Subsection 1.1</a></lu-nav-side-item>
		<lu-nav-side-item><a luNavSideLink href="#">Subsection 1.2</a></lu-nav-side-item>
	</lu-nav-side-group>
	<lu-nav-side-group label="Section#2 with a larger name" icon="peoplePerson" active>
		<lu-nav-side-item><a luNavSideLink href="#">Section 2.1</a></lu-nav-side-item>
		<lu-nav-side-item><a luNavSideLink href="#" active>Section 2.2</a></lu-nav-side-item>
		<lu-nav-side-item>
			<a luNavSideLink href="#">Section 2.3 <lu-numeric-badge navSideBadge value="9" /></a>
		</lu-nav-side-item>
	</lu-nav-side-group>
	<lu-nav-side-item>
		<a luNavSideLink href="#" icon="chartVerticalBar">Section 3 <lu-new-badge navSideBadge label="New" /></a>
	</lu-nav-side-item>
	<lu-nav-side-item>
		<a luNavSideLink href="#" icon="settingsEqualizer">
			Section 4
			<lu-new-badge navSideBadge label="New" />
			<lu-numeric-badge navSideBadge value="9" />
		</a>
	</lu-nav-side-item>
	<lu-nav-side-item navSideBottom>
		<button type="button" luNavSideLink icon="signHelp">Help</button>
	</lu-nav-side-item>
</lu-nav-side>`),
		};
	},
} as Meta;

export const Basic = { args: { label: 'Nom application', compact: false, banner: false, loading: false, mobileOpen: false } };
