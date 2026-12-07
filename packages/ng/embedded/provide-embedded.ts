import { OverlayContainer } from '@angular/cdk/overlay';
import { DOCUMENT, EnvironmentProviders, inject, makeEnvironmentProviders, provideEnvironmentInitializer } from '@angular/core';
import { provideCssVarNamespacing } from '@angular/platform-browser';
import { LuEmbeddedOverlayContainer } from './embedded-overlay-container';
import { LuEmbeddedShadowRoots } from './embedded-shadow-roots';

export interface LuEmbeddedOptions {
	/**
	 * Prefix of every CSS custom property of the application (`--<namespace>_name`), so that the custom properties
	 * of the page, and the ones it registers with `@property`, never reach it. Same value as `$cssVarNamespace` in
	 * the Sass configuration of the embedded stylesheets.
	 */
	namespace: string;
	/**
	 * URL of the stylesheet compiled from `@lucca-front/ng/src/embedded-document`, added once to the page
	 */
	documentStylesheet?: string;
}

/**
 * Configures an application embedded in pages that run their own Angular and Lucca Front versions, such as a
 * custom element built with `createCustomElement` from `@angular/elements`. Its root component uses
 * `ViewEncapsulation.ShadowDom`: the styles of the application, its overlays and its dialogs stay in that shadow
 * root, and the page only receives `documentStylesheet`.
 */
export function provideLuEmbedded({ namespace, documentStylesheet }: LuEmbeddedOptions): EnvironmentProviders {
	return makeEnvironmentProviders([
		provideCssVarNamespacing(namespace),
		LuEmbeddedShadowRoots,
		{ provide: OverlayContainer, useClass: LuEmbeddedOverlayContainer },
		provideEnvironmentInitializer(() => {
			inject(LuEmbeddedShadowRoots);
			if (documentStylesheet) {
				addStylesheet(inject(DOCUMENT), documentStylesheet);
			}
		}),
	]);
}

function addStylesheet(document: Document, href: string): void {
	const url = new URL(href, document.baseURI).href;
	if ([...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].some((link) => link.href === url)) {
		return;
	}
	const link = document.createElement('link');
	link.rel = 'stylesheet';
	link.href = url;
	document.head.appendChild(link);
}
