import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppLayoutComponent } from '@lucca-front/ng/app-layout';
import { FooterComponent } from '@lucca-front/ng/footer';
import { MainLayoutComponent } from '@lucca-front/ng/main-layout';
import { Meta, StoryObj } from '@storybook/angular-vite';

@Component({
	selector: 'app-layout-stories',
	templateUrl: './app-layout.stories.html',
	imports: [AppLayoutComponent, FooterComponent, MainLayoutComponent],
	styles: [
		`
			:host ::ng-deep {
				.appLayout {
					--components-appLayout-blockSize: 100%;
					--components-appLayout-inlineSize: 100%;
					resize: vertical;
					overflow: hidden;
					min-block-size: 394px;
					border-radius: var(--pr-t-border-radius-100);
					border: 1px solid var(--palettes-neutral-200);

					> * {
						font-family: monospace;
						padding-block: var(--pr-t-spacings-300);
						display: grid;
						place-items: center;

						&.appLayout-banner {
							padding-block: 0;
						}

						&.appLayout-navSide {
							padding-inline: var(--pr-t-spacings-400);
						}
					}
				}

				.appLayout-banner {
					background-color: var(--pr-t-elevation-surface-raised);
					box-shadow: var(--pr-t-elevation-shadow-overflow);
					position: relative;
					z-index: 2;

					&::before {
						content: '';
						position: absolute;
						inset-inline-start: var(--pr-t-spacings-100);
						inline-size: 122px;
						block-size: 32px;
						background-color: var(--palettes-neutral-50);
						border-radius: var(--pr-t-border-radius-50);
					}

					&::after {
						content: '';
						position: absolute;
						inset-inline-end: var(--pr-t-spacings-100);
						inline-size: 32px;
						block-size: 32px;
						background-color: var(--palettes-neutral-200);
						border-radius: var(--pr-t-border-radius-full);
					}
				}
				.appLayout-navSide {
					background-color: var(--palettes-neutral-500);
				}

				.demo-anchorScope {
					position: relative;
					anchor-scope: all;
					padding-block-end: var(--pr-t-spacings-300);
					padding-inline-end: var(--pr-t-spacings-300);
				}

				.demo-anchorScope .appLayout-main {
					display: block;
					place-items: normal;
					padding-block: 0;
				}

				.demo-content {
					block-size: 600px;
				}

				.demo-anchored {
					position: absolute;
					inset-inline-end: calc(var(--commons-appLayout-main-insetInlineEnd) + var(--pr-t-spacings-150));
					inset-block-end: calc(var(--commons-appLayout-main-insetBlockEnd) + var(--pr-t-spacings-150));
					inline-size: var(--pr-t-spacings-600);
					block-size: var(--pr-t-spacings-600);
					border-radius: var(--pr-t-border-radius-default);
					background-color: var(--palettes-product-500);
				}
			}
		`,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class AppLayoutStory {}

export default {
	title: 'QA/AppLayout',
	component: AppLayoutStory,
} as Meta;

const template = () => ({});

export const Basic: StoryObj<AppLayoutStory> = {
	args: {},
	render: template,
};
