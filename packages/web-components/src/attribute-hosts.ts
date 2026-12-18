import {
	ApplicationRef,
	Binding,
	ChangeDetectionStrategy,
	Component,
	ComponentRef,
	createComponent,
	DestroyRef,
	DirectiveWithBindings,
	EnvironmentInjector,
	inputBinding,
	outputBinding,
	reflectComponentType,
	signal,
	Type,
	WritableSignal,
} from '@angular/core';
import { ValidatorFn } from '@angular/forms';
import { isRenderedByAngular } from './define-element';
import {
	closestComponent,
	ELEMENT_COMPONENT,
	ELEMENT_RECREATE,
	ELEMENT_SIDECAR,
	ELEMENT_SIDECAR_CREATED,
	ElementComponent,
	ElementComponentHost,
	elementConnectedHooks,
	ElementRecreateHost,
	ElementSidecarCreatedHost,
	ElementSidecarHost,
} from './element-component';
import { isHostWrite, restoreHostWrites, trackHostWrites } from './host-writes';

export interface AttributeHostInput {
	/** Input name, as in an Angular template */
	name: string;
	/**
	 * Turns the attribute value, or the property set by the page, into the input value. What it creates for the value is
	 * released through `onDestroy`, once the page gives another value or the directive is destroyed.
	 */
	transform?: (value: unknown, injector: EnvironmentInjector, onDestroy: (teardown: () => void) => void) => unknown;
}

/**
 * A directive, or a component with an attribute selector (`[lu-dropdown-action]`), applied to the elements of the page
 * carrying its attribute.
 */
export interface AttributeHost {
	/** Attribute of the Angular selector */
	attribute: string;
	type: Type<unknown>;
	/** Inputs read from the element: its property of the same name, or else its attribute */
	inputs?: readonly (string | AttributeHostInput)[];
	/** Outputs dispatched as `CustomEvent`s on the element */
	outputs?: readonly string[];
	/**
	 * Input the directive cannot work without (`luUserPopover`): the directive is not applied while the page gives no
	 * value for it, and is once the page sets the attribute
	 */
	requiredInput?: string;
	/**
	 * Applied to a registered custom element instead of a native one (`users` on `lu-simple-select`): the directive is
	 * created next to the element's component and injects from it, see `ELEMENT_SIDECAR`
	 */
	sidecar?: boolean;
	/** Checks `required` on the value a sidecar directive makes the component publish, when it is not a plain one */
	requiredValidator?: ValidatorFn;
	/**
	 * Attributes of the hosts providing what the directive injects (`totalCount` or `users` for `withSelectAll`): the
	 * directive is not applied, with a warning, while the element has none of them
	 */
	requiresOneOf?: { attributes: readonly string[]; warning: string };
}

/**
 * Hosts the directives applied to an element of the page that no component of an attribute host takes.
 */
@Component({
	selector: 'lu-web-components-directive-host',
	template: '<ng-content />',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DirectiveHostComponent {}

interface ActivatedElement {
	// Attributes of the attribute hosts applied, to recreate the component when the page adds or removes one
	key: string;
	// Inputs given by the page, updated when it changes their attribute
	boundInputs: Map<string, BoundInput>;
	// Inputs of the attribute hosts applied, bound or not
	inputNames: Set<string>;
	// Component of the custom element given sidecar directives, which Angular Elements recreates when it is moved
	owner?: unknown;
	destroy(): void;
}

/**
 * Applies the attribute hosts to the elements of the page carrying their attribute, as in a template: Angular cannot
 * match the page markup against selectors, so each element gets a component created on it, with the directives.
 */
export function activateAttributeHosts(injector: EnvironmentInjector, hosts: readonly AttributeHost[]): void {
	const appRef = injector.get(ApplicationRef);
	const activated = new Map<HTMLElement, ActivatedElement>();
	const rejected = new WeakSet<HTMLElement>();
	// Elements warned about a missing attribute, by host
	const warned = new WeakMap<HTMLElement, Set<AttributeHost>>();
	// Elements this function created a component on, which Angular marks as its own
	const hostedElements = new WeakSet<HTMLElement>();
	const selector = hosts.map(({ attribute }) => `[${attribute}]`).join(',');
	// Attribute names are lowercase in an HTML document
	const hostAttributes = new Set(hosts.map(({ attribute }) => attribute.toLowerCase()));

	const isCustomElement = (element: HTMLElement) => element.localName.includes('-');
	const hasRequiredAttribute = (element: HTMLElement, host: AttributeHost) => {
		if (!host.requiresOneOf || host.requiresOneOf.attributes.some((attribute) => element.hasAttribute(attribute))) {
			return true;
		}
		const warnedHosts = warned.get(element) ?? new Set<AttributeHost>();
		if (!warnedHosts.has(host)) {
			warned.set(element, warnedHosts.add(host));
			console.warn(host.requiresOneOf.warning, element);
		}
		return false;
	};
	const appliedHosts = (element: HTMLElement) =>
		hosts.filter((host) => !!host.sidecar === isCustomElement(element) && element.hasAttribute(host.attribute) && hasRequiredInput(element, host, injector) && hasRequiredAttribute(element, host));
	const keyOf = (applied: readonly AttributeHost[]) => applied.map(({ attribute }) => attribute).join(' ');

	const activate = (element: HTMLElement, force = false) => {
		// The component of a registered custom element of the page, once connected
		const ownComponent = isCustomElement(element) ? ((element as Partial<ElementComponentHost>)[ELEMENT_COMPONENT]?.() ?? null) : null;
		// The template of a component already applies its directives (the tooltips of `lu-file-entry`)
		if (isRenderedByAngular(element) && !hostedElements.has(element) && !ownComponent) {
			return;
		}
		let applied = appliedHosts(element);
		const current = activated.get(element);
		if (!force && current?.key === keyOf(applied) && current.owner === ownComponent?.instance) {
			return;
		}
		if (current?.owner && current.owner === ownComponent?.instance && ELEMENT_RECREATE in element) {
			// The directives configured the component (data source, templates…), and the views they created inject them: the
			// component is created again, then gets the directives the page gives now, see `elementConnectedHooks`
			(element as HTMLElement & ElementRecreateHost)[ELEMENT_RECREATE]();
			return;
		}
		if (activated.has(element)) {
			deactivate(element);
			// Read again once the inputs are released: a removed attribute no longer gives a value
			applied = appliedHosts(element);
		}
		const key = keyOf(applied);
		// A custom element's host belongs to its own component (`lu-listbox-option` would lose its option)
		const components = applied.filter(({ type }) => reflectComponentType(type));
		const misplaced = isCustomElement(element) ? keyOf(hosts.filter((host) => !host.sidecar && element.hasAttribute(host.attribute))) : components.length > 1 ? key : '';
		if (misplaced && !rejected.has(element)) {
			rejected.add(element);
			console.warn(`${misplaced} is not supported on this element: put it on a native element, one component per element.`, element);
		}
		if (!applied.length || components.length > 1) {
			return;
		}

		const boundInputs: ActivatedElement['boundInputs'] = new Map();
		// Without its required input, the directive is destroyed rather than given nothing
		const onMissing = () => queueMicrotask(() => activate(element, true));
		const bindingsOf = ({ inputs = [], outputs = [], requiredInput }: AttributeHost): Binding[] => [
			...inputs.flatMap((input) => {
				const hostInput = typeof input === 'string' ? { name: input } : input;
				const binding = bindInput(element, hostInput, injector, hostInput.name === requiredInput ? onMissing : undefined);
				if (!binding) {
					return [];
				}
				boundInputs.set(hostInput.name.toLowerCase(), binding);
				return [inputBinding(hostInput.name, binding.value)];
			}),
			...outputs.map((name) => outputBinding(name, (detail: unknown) => element.dispatchEvent(new CustomEvent(name, { detail })))),
		];
		const inputNames = new Set(applied.flatMap(({ inputs = [] }) => inputs.map((input) => (typeof input === 'string' ? input : input.name).toLowerCase())));
		if (isCustomElement(element)) {
			if (ownComponent) {
				const directives = applied.map((host) => ({ type: host.type, bindings: bindingsOf(host) }));
				activated.set(element, activateSidecar(element, ownComponent, directives, { key, boundInputs, inputNames }));
				(element as Partial<ElementSidecarCreatedHost>)[ELEMENT_SIDECAR_CREATED]?.(applied.find(({ requiredValidator }) => requiredValidator)?.requiredValidator);
			}
			return;
		}
		const component = components[0];
		const directives: DirectiveWithBindings<unknown>[] = applied.filter((host) => host !== component).map((host) => ({ type: host.type, bindings: bindingsOf(host) }));

		// Angular replaces the `class` attribute with the component's host class: keep the page's (`button`…)
		const pageClasses = [...element.classList];
		const content = [...element.childNodes];
		const type = component?.type ?? DirectiveHostComponent;
		trackHostWrites(element);
		const componentRef: ComponentRef<unknown> = createComponent(type, {
			environmentInjector: injector,
			// Resolved on each lookup, as the parent element's component may be created later
			elementInjector: {
				get: (token: unknown, notFoundValue?: unknown, options?: unknown) => {
					const parent = closestComponent(element)?.injector;
					return parent ? parent.get(token as Type<unknown>, notFoundValue, options as object) : notFoundValue;
				},
			},
			hostElement: element,
			// The host content is replaced by the component's: project it back
			projectableNodes: projectNodes(content, reflectComponentType(type)?.ngContentSelectors ?? ['*']),
			bindings: component ? bindingsOf(component) : [],
			directives,
		});
		// The static classes of the component, applied over the page's
		const componentClasses = [...element.classList];
		element.classList.add(...pageClasses);
		hostedElements.add(element);
		appRef.attachView(componentRef.hostView);
		// Elements inside inject from it, as in a template
		const elementComponent = { injector: componentRef.injector, instance: componentRef.instance };
		(element as HTMLElement & ElementComponentHost)[ELEMENT_COMPONENT] = () => elementComponent;

		activated.set(element, {
			key,
			boundInputs,
			inputNames,
			destroy: () => {
				// Angular removes the host element along with its component: put it back where the page has it
				const { parentNode, nextSibling } = element;
				// Without a component, the children are the page's, as it may have changed them since
				const children = component ? content : [...element.childNodes];
				delete (element as Partial<ElementComponentHost>)[ELEMENT_COMPONENT];
				componentRef.destroy();
				boundInputs.forEach((binding) => binding.release());
				// Ready to be activated again, with the attributes and classes the page has now
				element.replaceChildren(...children);
				element.classList.remove(...componentClasses.filter((name) => !pageClasses.includes(name)));
				restoreHostWrites(element);
				if (parentNode && element.parentNode !== parentNode) {
					parentNode.insertBefore(element, nextSibling?.parentNode === parentNode ? nextSibling : null);
				}
			},
		});
	};

	/**
	 * Creates the directives next to the component of a custom element, see `ELEMENT_SIDECAR`. They are destroyed along
	 * with it.
	 */
	const activateSidecar = (
		element: HTMLElement & ElementSidecarHost,
		ownComponent: ElementComponent,
		directives: DirectiveWithBindings<unknown>[],
		bound: Pick<ActivatedElement, 'key' | 'boundInputs' | 'inputNames'>,
	): ActivatedElement => {
		const sidecarRef = createComponent(DirectiveHostComponent, { environmentInjector: injector, elementInjector: ownComponent.injector, directives });
		appRef.attachView(sidecarRef.hostView);
		element[ELEMENT_SIDECAR] = sidecarRef.injector;
		// The page can change its attributes while it is out of the document (a closed filter pill)
		observer.observe(element, { attributes: true });
		const entry: ActivatedElement = {
			...bound,
			owner: ownComponent.instance,
			destroy: () => {
				removeDestroyHook();
				delete element[ELEMENT_SIDECAR];
				sidecarRef.destroy();
				entry.boundInputs.forEach((binding) => binding.release());
			},
		};
		const removeDestroyHook = ownComponent.injector.get(DestroyRef).onDestroy(() => {
			if (activated.get(element) === entry) {
				deactivate(element);
			}
		});
		return entry;
	};

	const deactivate = (element: HTMLElement) => {
		activated.get(element)?.destroy();
		activated.delete(element);
	};

	// Removed elements: checked once the mutations are done, so that an element moved elsewhere is kept. Sidecar directives
	// are destroyed with the component they configured, which can outlive its template (the popover of a filter pill)
	const deactivateRemoved = () =>
		queueMicrotask(() =>
			[...activated].forEach(([element, { owner }]) => {
				if (!element.isConnected && !owner) {
					deactivate(element);
				}
			}),
		);

	const activateWithin = (root: ParentNode) => {
		if (root instanceof HTMLElement && root.matches(selector)) {
			activate(root);
		}
		root.querySelectorAll<HTMLElement>(selector).forEach((element) => activate(element));
	};

	const onAttributeChange = (element: HTMLElement, name: string) => {
		// Written by the component on its host: setting it again, or creating the component again, would loop
		if (isHostWrite(element, name)) {
			return;
		}
		const entry = activated.get(element);
		const binding = entry?.boundInputs.get(name);
		const value = element.getAttribute(name);
		if (binding && value !== null) {
			binding.setAttribute(value);
		} else if (hostAttributes.has(name) || entry?.inputNames.has(name)) {
			// An attribute host or an input added or removed: bindings are set once, the component is created again
			activate(element, true);
		}
	};

	const observer = new MutationObserver((mutations) => {
		mutations.forEach((mutation) => {
			if (mutation.type === 'attributes' && mutation.target instanceof HTMLElement) {
				onAttributeChange(mutation.target, mutation.attributeName!);
			}
			mutation.addedNodes.forEach((node) => node instanceof HTMLElement && activateWithin(node));
		});
		if (mutations.some((mutation) => mutation.removedNodes.length > 0)) {
			deactivateRemoved();
		}
	});

	const start = () => {
		activateWithin(document.body);
		elementConnectedHooks.add((element) => element.matches(selector) && activate(element));
		observer.observe(document.body, { childList: true, subtree: true, attributes: true });
	};
	if (document.readyState === 'loading') {
		// Let the page scripts set the properties first (`luUserPopover`…)
		document.addEventListener('DOMContentLoaded', start, { once: true });
	} else {
		start();
	}
}

/**
 * Splits nodes between the `<ng-content>` slots of a component, as Angular does in a template: an element goes to the
 * first slot whose selector it matches, anything else to the default slot.
 */
function projectNodes(nodes: readonly Node[], selectors: readonly string[]): Node[][] {
	const slots = selectors.map((): Node[] => []);
	const defaultSlot = selectors.indexOf('*');
	for (const node of nodes) {
		const slot = node instanceof Element ? selectors.findIndex((selector) => selector !== '*' && node.matches(selector)) : -1;
		(slots[slot === -1 ? defaultSlot : slot] ?? []).push(node);
	}
	return slots;
}

/**
 * Whether the page gives a value for the required input of `host`, if it has one, as a property or an attribute.
 */
function hasRequiredInput(element: HTMLElement, { requiredInput, inputs = [] }: AttributeHost, injector: EnvironmentInjector): boolean {
	if (!requiredInput) {
		return true;
	}
	const input = inputs.map((item) => (typeof item === 'string' ? { name: item } : item)).find(({ name }) => name === requiredInput) ?? { name: requiredInput };
	const value = Object.hasOwn(element, requiredInput) ? (element as unknown as Record<string, unknown>)[requiredInput] : element.getAttribute(requiredInput);
	const teardowns: (() => void)[] = [];
	const given = transformValue(input, value, injector, (teardown) => teardowns.push(teardown)) != null;
	teardowns.forEach((teardown) => teardown());
	return given;
}

function transformValue(input: AttributeHostInput, value: unknown, injector: EnvironmentInjector, onDestroy: (teardown: () => void) => void): unknown {
	return input.transform ? input.transform(value, injector, onDestroy) : value;
}

interface BoundInput {
	value: WritableSignal<unknown>;
	/** Sets the input to the new value of its attribute */
	setAttribute(value: string): void;
	/** Removes the property added to the element, leaving the value the page set as a plain property */
	release(): void;
}

/**
 * The value of an input given by the page, as a property of the element or else as an attribute, kept in a signal.
 * The property stays settable by the page afterwards, unless it is a native one (`disabled`), set through the attribute.
 * The last value given wins, from the property or the attribute. An absent value of a required input calls `onMissing`
 * instead of reaching the directive.
 */
function bindInput(element: HTMLElement, input: AttributeHostInput, injector: EnvironmentInjector, onMissing?: () => void): BoundInput | null {
	const properties = element as unknown as Record<string, unknown>;
	const isOwnProperty = Object.hasOwn(element, input.name);
	if (!isOwnProperty && !element.hasAttribute(input.name)) {
		// Not given: the input keeps its default value
		return null;
	}
	let pageValue = isOwnProperty ? properties[input.name] : element.getAttribute(input.name);
	// Whether the page last set the property: it is kept when the element is activated again, unlike an attribute removed
	let fromProperty = isOwnProperty;
	let teardowns: (() => void)[] = [];
	const transform = (newValue: unknown) => {
		const previousTeardowns = teardowns;
		teardowns = [];
		const transformed = transformValue(input, newValue, injector, (teardown) => teardowns.push(teardown));
		return { transformed, release: () => previousTeardowns.forEach((teardown) => teardown()) };
	};
	const value = signal(transform(pageValue).transformed);
	const update = (newValue: unknown, property: boolean) => {
		pageValue = newValue;
		fromProperty = property;
		const { transformed, release } = transform(newValue);
		if (onMissing && transformed == null) {
			onMissing();
		} else {
			value.set(transformed);
		}
		release();
	};

	const hasAccessor = isOwnProperty || !(input.name in element);
	if (hasAccessor) {
		delete properties[input.name];
		Object.defineProperty(element, input.name, {
			get: () => pageValue,
			set: (newValue: unknown) => update(newValue, true),
			configurable: true,
		});
	}
	return {
		value,
		setAttribute: (newValue) => update(newValue, false),
		release: () => {
			teardowns.forEach((teardown) => teardown());
			teardowns = [];
			if (hasAccessor) {
				delete properties[input.name];
				if (fromProperty) {
					properties[input.name] = pageValue;
				}
			}
		},
	};
}
