import { MobileNavigationComponent, MobileNavigationItemComponent, MobileNavigationLinkComponent } from '@lucca/prisme/mobile-navigation';
import { Meta, moduleMetadata } from '@storybook/angular-vite';
import { cleanupTemplate } from '@/helpers/stories';

interface MobileNavigationBasicStory {
	label: string;
}

export default {
	title: 'Documentation/Navigation/MobileNavigation/Angular/Basic',
	argTypes: {
		label: {
			control: 'text',
			description: 'Nom accessible de la navigation.',
			table: { category: 'inputs' },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [MobileNavigationComponent, MobileNavigationItemComponent, MobileNavigationLinkComponent],
		}),
	],
	render: (args: MobileNavigationBasicStory) => {
		return {
			props: args,
			template: cleanupTemplate(`<lu-mobile-navigation label="${args.label}">
	<lu-mobile-navigation-item>
		<a luMobileNavigationLink href="#" icon="heart" active>Label</a>
	</lu-mobile-navigation-item>
	<lu-mobile-navigation-item>
		<a luMobileNavigationLink href="#" icon="heart">Label</a>
	</lu-mobile-navigation-item>
	<lu-mobile-navigation-item>
		<a luMobileNavigationLink href="#" icon="heart" counter="2">Label</a>
	</lu-mobile-navigation-item>
	<lu-mobile-navigation-item>
		<button type="button" luMobileNavigationLink icon="menuBurger">More</button>
	</lu-mobile-navigation-item>
</lu-mobile-navigation>`),
		};
	},
} as Meta;

export const Basic = { args: { label: 'Nom application' } };
