import { ChangeDetectorRef, computed, DestroyRef, EnvironmentInjector, signal, Signal, WritableSignal } from '@angular/core';
import { FilterBarComponent, FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { ELEMENT_COMPONENT, ELEMENT_PAGE_CONTENT, ElementComponent, ElementComponentHost, elementConnectedHooks } from './element-component';
import { pageTemplateRef } from './page-template';

// Fields of `FilterBarComponent` built from its content query, which does not see the page pills
interface FilterBarPills {
	pills: Signal<readonly FilterPillComponent[]>;
	optionalPills: Signal<FilterPillComponent[]>;
}

// Pills of each filter bar of the page, updated when a pill is connected or removed
const barPills = new WeakMap<FilterBarComponent, WritableSignal<readonly FilterPillComponent[]>>();

const componentOf = (element: Element): ElementComponent | null => (element as Partial<ElementComponentHost>)[ELEMENT_COMPONENT]?.() ?? null;

function refreshPills(barElement: Element): void {
	const bar = componentOf(barElement)?.instance;
	const pills = bar instanceof FilterBarComponent ? barPills.get(bar) : undefined;
	if (pills) {
		const instances = [...barElement.querySelectorAll('lu-filter-pill')].map((pill) => componentOf(pill)?.instance).filter((pill): pill is FilterPillComponent => pill instanceof FilterPillComponent);
		pills.set(instances);
	}
}

/**
 * Gives a filter bar of the page the pills of the page, for its menu of optional pills, and the `<template>` elements
 * marked `luFilterPillAddonBefore` or `luFilterPillAddonAfter` as addons.
 */
function connectFilterBar(element: HTMLElement): void {
	const component = componentOf(element);
	if (!component || !(component.instance instanceof FilterBarComponent) || barPills.has(component.instance)) {
		return;
	}
	const bar = component.instance;
	const { injector } = component;
	const pills = signal<readonly FilterPillComponent[]>([]);
	barPills.set(bar, pills);
	// Read lazily by the bar's computed values and template, and not read yet as long as there is no optional pill
	Object.assign(bar as unknown as FilterBarPills, {
		pills,
		optionalPills: computed(() => pills().filter((pill) => pill.optional())),
	});
	refreshPills(element);
	injector.get(ChangeDetectorRef).markForCheck();

	const observer = new MutationObserver(() => refreshPills(element));
	observer.observe(element, { childList: true, subtree: true });

	const destroyRef = injector.get(DestroyRef);
	destroyRef.onDestroy(() => observer.disconnect());
	const environmentInjector = injector.get(EnvironmentInjector);
	const templates = injector.get(ELEMENT_PAGE_CONTENT).filter((node) => node instanceof HTMLTemplateElement);
	const addon = (attribute: string) => {
		const template = templates.find((node) => node.hasAttribute(attribute));
		return template ? (pageTemplateRef(template, environmentInjector, (teardown) => destroyRef.onDestroy(teardown)) ?? null) : null;
	};
	bar.addonBefore.set(addon('luFilterPillAddonBefore'));
	bar.addonAfter.set(addon('luFilterPillAddonAfter'));
}

/**
 * Connects the filter bars of the page to their pills and addons, see `connectFilterBar`.
 */
export function connectFilterBars(): void {
	elementConnectedHooks.add((element) => {
		if (element.localName === 'lu-filter-bar') {
			connectFilterBar(element);
		} else if (element.localName === 'lu-filter-pill') {
			const barElement = element.closest('lu-filter-bar');
			if (barElement) {
				refreshPills(barElement);
			}
		}
	});
}
