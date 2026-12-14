import {
	ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	createComponent,
	ElementRef,
	EnvironmentInjector,
	inject,
	Injector,
	input,
	OnInit,
	TemplateRef,
	viewChild,
	ViewEncapsulation,
} from '@angular/core';
import { ELEMENT_COMPONENT, ElementComponentHost } from './element-component';

/**
 * Renders a copy of a `<template>` written by the page. The elements in it inject from where the template is rendered
 * (the popover of a dropdown), as they would in an `<ng-template>`.
 */
@Component({
	selector: 'lu-web-components-page-template',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
	host: { style: 'display: contents' },
})
class PageTemplateContentComponent implements OnInit {
	readonly #host = inject<ElementRef<HTMLElement & ElementComponentHost>>(ElementRef).nativeElement;

	/**
	 * Template of the page to render
	 */
	readonly template = input.required<HTMLTemplateElement>();

	constructor() {
		const component = { injector: inject(Injector), instance: this };
		this.#host[ELEMENT_COMPONENT] = () => component;
	}

	ngOnInit(): void {
		this.#host.append(document.importNode(this.template().content, true));
	}
}

/**
 * Holds the `TemplateRef` rendering a `<template>` of the page.
 */
@Component({
	selector: 'lu-web-components-page-template-ref',
	imports: [PageTemplateContentComponent],
	template: `
		<ng-template #content>
			<lu-web-components-page-template [template]="template()" />
		</ng-template>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class PageTemplateRefComponent {
	/**
	 * Template of the page to render
	 */
	readonly template = input.required<HTMLTemplateElement>();

	readonly content = viewChild.required<TemplateRef<unknown>>('content');
}

const templateRefs = new WeakMap<HTMLTemplateElement, TemplateRef<unknown>>();

/**
 * The `TemplateRef` rendering a `<template>` of the page, given as an element or its id: what an Angular template gives
 * to `[luDropdown]` or `[luPopover2]`.
 */
export function pageTemplateRef(template: unknown, injector: EnvironmentInjector): TemplateRef<unknown> | undefined {
	const element = typeof template === 'string' ? document.getElementById(template.replace(/^#/, '')) : template;
	if (!(element instanceof HTMLTemplateElement)) {
		console.warn(`No <template> matches ${String(template)}`);
		return undefined;
	}
	let templateRef = templateRefs.get(element);
	if (!templateRef) {
		const componentRef = createComponent(PageTemplateRefComponent, { environmentInjector: injector });
		componentRef.setInput('template', element);
		injector.get(ApplicationRef).attachView(componentRef.hostView);
		componentRef.changeDetectorRef.detectChanges();
		templateRef = componentRef.instance.content();
		templateRefs.set(element, templateRef);
	}
	return templateRef;
}
