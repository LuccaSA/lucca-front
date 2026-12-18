import { provideHttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AppLayoutComponent } from '@lucca-front/ng/app-layout';
import { ButtonComponent } from '@lucca-front/ng/button';
import { ContainerComponent } from '@lucca-front/ng/container';
import { MainLayoutBlockComponent, MainLayoutComponent } from '@lucca-front/ng/main-layout';
import { EmptyStateDescriptionDirective, EmptyStatePageComponent, EmptyStateSectionComponent } from '@lucca-front/ng/empty-state';
import { LuSafeExternalSvgPipe } from '@lucca-front/ng/safe-content';
import { applicationConfig, Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { CDN_URL } from '@lucca-front/ng/core';

@Component({
	selector: 'empty-state-section-stories',
	templateUrl: './empty-state-section.stories.html',
	imports: [LuSafeExternalSvgPipe, EmptyStateSectionComponent, EmptyStateDescriptionDirective, ButtonComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class EmptyStateSectionStory {
	protected readonly cdnUrl = CDN_URL;
}

@Component({
	selector: 'empty-state-section-layout-stories',
	templateUrl: './empty-state-section-layout.stories.html',
	imports: [LuSafeExternalSvgPipe, EmptyStateSectionComponent, EmptyStatePageComponent, AppLayoutComponent, MainLayoutComponent, MainLayoutBlockComponent, ContainerComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class EmptyStateSectionLayoutStory {
	protected readonly cdnUrl = CDN_URL;
	readonly layout = input.required<'box' | 'dataTable' | 'container' | 'pageInContainer'>();
}

@Component({
	selector: 'empty-state-section-page-scroll-stories',
	templateUrl: './empty-state-section-page-scroll.stories.html',
	imports: [LuSafeExternalSvgPipe, EmptyStateSectionComponent, AppLayoutComponent, MainLayoutComponent, MainLayoutBlockComponent, ContainerComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	styles: ':host { display: block; margin: -1rem; }',
})
class EmptyStateSectionPageScrollStory {
	protected readonly cdnUrl = CDN_URL;
	readonly table = input.required<'indexTable' | 'dataTableNoOverflow'>();
}

@Component({
	selector: 'empty-state-section-page-scroll-legacy-stories',
	templateUrl: './empty-state-section-page-scroll-legacy.stories.html',
	imports: [LuSafeExternalSvgPipe, EmptyStateSectionComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	styles: ':host { display: block; margin: -1rem; }',
})
class EmptyStateSectionPageScrollLegacyStory {
	protected readonly cdnUrl = CDN_URL;
}

export default {
	title: 'QA/EmptyState/Section',
	component: EmptyStateSectionStory,
	decorators: [
		applicationConfig({
			providers: [provideHttpClient()],
		}),
	],
} as Meta;

const template = () => ({});

export const Basic: StoryObj<EmptyStateSectionStory> = {
	args: {},
	render: template,
};

export const InsideBox: StoryObj<EmptyStateSectionLayoutStory> = {
	decorators: [moduleMetadata({ imports: [EmptyStateSectionLayoutStory] })],
	render: () => ({ template: '<empty-state-section-layout-stories layout="box" />' }),
};

export const InsideContainer: StoryObj<EmptyStateSectionLayoutStory> = {
	decorators: [moduleMetadata({ imports: [EmptyStateSectionLayoutStory] })],
	render: () => ({ template: '<empty-state-section-layout-stories layout="container" />' }),
};

export const InsideDataTable: StoryObj<EmptyStateSectionLayoutStory> = {
	decorators: [moduleMetadata({ imports: [EmptyStateSectionLayoutStory] })],
	render: () => ({ template: '<empty-state-section-layout-stories layout="dataTable" />' }),
};

export const PageInContainer: StoryObj<EmptyStateSectionLayoutStory> = {
	decorators: [moduleMetadata({ imports: [EmptyStateSectionLayoutStory] })],
	render: () => ({ template: '<empty-state-section-layout-stories layout="pageInContainer" />' }),
};

export const IndexTableInScrollingMainLayout: StoryObj<EmptyStateSectionPageScrollStory> = {
	decorators: [moduleMetadata({ imports: [EmptyStateSectionPageScrollStory] })],
	render: () => ({ template: '<empty-state-section-page-scroll-stories table="indexTable" />' }),
};

export const DataTableNoOverflowInScrollingMainLayout: StoryObj<EmptyStateSectionPageScrollStory> = {
	decorators: [moduleMetadata({ imports: [EmptyStateSectionPageScrollStory] })],
	render: () => ({ template: '<empty-state-section-page-scroll-stories table="dataTableNoOverflow" />' }),
};

export const IndexTableInScrollingPageLegacy: StoryObj<EmptyStateSectionPageScrollLegacyStory> = {
	decorators: [moduleMetadata({ imports: [EmptyStateSectionPageScrollLegacyStory] })],
	render: () => ({ template: '<empty-state-section-page-scroll-legacy-stories />' }),
};
