import { inject, Provider, Renderer2, RendererFactory2, RendererType2 } from '@angular/core';
import { ɵDomRendererFactory2 } from '@angular/platform-browser';

interface HostWrites {
	// Value before the first write, and last value written
	attributes: Map<string, { initial: string | null; written: string | null }>;
	classes: Map<string, { initial: boolean; written: boolean }>;
}

const trackedElements = new WeakMap<Element, HostWrites>();

/**
 * Starts recording the attributes and classes Angular writes on an element of the page (`role` and `tabindex` set by a
 * tooltip), to restore them with `restoreHostWrites`.
 */
export function trackHostWrites(element: Element): void {
	trackedElements.set(element, { attributes: new Map(), classes: new Map() });
}

/**
 * Restores the attributes and classes Angular wrote on an element since `trackHostWrites`, unless the page changed them
 * since: they are the page's then.
 */
export function restoreHostWrites(element: Element): void {
	const writes = trackedElements.get(element);
	trackedElements.delete(element);
	writes?.attributes.forEach(({ initial, written }, name) => {
		if (element.getAttribute(name) === written) {
			if (initial === null) {
				element.removeAttribute(name);
			} else {
				element.setAttribute(name, initial);
			}
		}
	});
	writes?.classes.forEach(({ initial, written }, name) => {
		if (element.classList.contains(name) === written) {
			element.classList.toggle(name, initial);
		}
	});
}

/**
 * Whether Angular wrote the current value of an attribute of an element given to `trackHostWrites` (the `id` a tooltip
 * gives its trigger): not a change made by the page.
 */
export function isHostWrite(element: Element, name: string): boolean {
	const write = trackedElements.get(element)?.attributes.get(name);
	return !!write && element.getAttribute(name) === write.written;
}

function recordAttribute(element: unknown, name: string, value: string | null): void {
	const writes = trackedElements.get(element as Element);
	// The `class` attribute holds the static host classes, restored by the attribute hosts
	if (!writes || name === 'class') {
		return;
	}
	const write = writes.attributes.get(name) ?? { initial: (element as Element).getAttribute(name), written: value };
	writes.attributes.set(name, { ...write, written: value });
}

function recordClass(element: unknown, name: string, value: boolean): void {
	const writes = trackedElements.get(element as Element);
	if (writes) {
		const write = writes.classes.get(name) ?? { initial: (element as Element).classList.contains(name), written: value };
		writes.classes.set(name, { ...write, written: value });
	}
}

// A member of the proxied object, its methods bound to it
function forward(target: object, key: string | symbol): unknown {
	const value: unknown = Reflect.get(target, key);
	return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(target) : value;
}

function trackingRenderer(renderer: Renderer2): Renderer2 {
	return new Proxy(renderer, {
		get(target, key) {
			switch (key) {
				case 'setAttribute':
					return (element: unknown, name: string, value: string, namespace?: string | null) => {
						recordAttribute(element, name, value);
						target.setAttribute(element, name, value, namespace);
					};
				case 'removeAttribute':
					return (element: unknown, name: string, namespace?: string | null) => {
						recordAttribute(element, name, null);
						target.removeAttribute(element, name, namespace);
					};
				case 'addClass':
					return (element: unknown, name: string) => {
						recordClass(element, name, true);
						target.addClass(element, name);
					};
				case 'removeClass':
					return (element: unknown, name: string) => {
						recordClass(element, name, false);
						target.removeClass(element, name);
					};
			}
			return forward(target, key);
		},
	});
}

/**
 * Renderers recording what they write on the elements given to `trackHostWrites`.
 */
export function provideHostWritesTracking(): Provider {
	return {
		provide: RendererFactory2,
		useFactory: (): RendererFactory2 => {
			const factory = inject(ɵDomRendererFactory2);
			return new Proxy(factory, {
				get(target, key) {
					if (key === 'createRenderer') {
						return (element: unknown, type: RendererType2 | null) => trackingRenderer(target.createRenderer(element, type));
					}
					return forward(target, key);
				},
			});
		},
	};
}
