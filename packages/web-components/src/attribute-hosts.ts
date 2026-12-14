import {
	ApplicationRef,
	Binding,
	ChangeDetectionStrategy,
	Component,
	ComponentRef,
	createComponent,
	DirectiveWithBindings,
	EnvironmentInjector,
	inputBinding,
	outputBinding,
	reflectComponentType,
	signal,
	Type,
	WritableSignal,
} from '@angular/core';
import { closestComponent, ELEMENT_COMPONENT, ElementComponentHost } from './element-component';

export interface AttributeHostInput {
	/** Input name, as in an Angular template */
	name: string;
	/** Turns the attribute value, or the property set by the page, into the input value */
	transform?: (value: unknown, injector: EnvironmentInjector) => unknown;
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
	// Inputs bound from an attribute, updated when the page changes it
	attributeInputs: Map<string, { input: AttributeHostInput; value: WritableSignal<unknown> }>;
	// Inputs of the attribute hosts applied, bound or not
	inputNames: Set<string>;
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
	const selector = hosts.map(({ attribute }) => `[${attribute}]`).join(',');
	// Attribute names are lowercase in an HTML document
	const hostAttributes = new Set(hosts.map(({ attribute }) => attribute.toLowerCase()));

	const activate = (element: HTMLElement, force = false) => {
		const applied = hosts.filter((host) => element.hasAttribute(host.attribute) && hasRequiredInput(element, host, injector));
		const key = applied.map(({ attribute }) => attribute).join(' ');
		if (!force && activated.get(element)?.key === key) {
			return;
		}
		deactivate(element);
		if (!applied.length) {
			return;
		}
		// A custom element's host belongs to its own component (`lu-listbox-option` would lose its option)
		const components = applied.filter(({ type }) => reflectComponentType(type));
		if (element.localName.includes('-') || components.length > 1) {
			if (!rejected.has(element)) {
				rejected.add(element);
				console.warn(`${key} is not supported on this element: put it on a native element, one component per element.`, element);
			}
			return;
		}

		const attributeInputs: ActivatedElement['attributeInputs'] = new Map();
		const bindingsOf = ({ inputs = [], outputs = [] }: AttributeHost): Binding[] => [
			...inputs.flatMap((input) => {
				const hostInput = typeof input === 'string' ? { name: input } : input;
				const binding = bindInput(element, hostInput, injector);
				if (binding?.fromAttribute) {
					attributeInputs.set(hostInput.name.toLowerCase(), { input: hostInput, value: binding.value });
				}
				return binding ? [inputBinding(hostInput.name, binding.value)] : [];
			}),
			...outputs.map((name) => outputBinding(name, (detail: unknown) => element.dispatchEvent(new CustomEvent(name, { detail })))),
		];
		const component = components[0];
		const directives: DirectiveWithBindings<unknown>[] = applied.filter((host) => host !== component).map((host) => ({ type: host.type, bindings: bindingsOf(host) }));

		// Angular replaces the `class` attribute with the component's host class: keep the page's (`button`…)
		const pageClasses = [...element.classList];
		const content = [...element.childNodes];
		const type = component?.type ?? DirectiveHostComponent;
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
		element.classList.add(...pageClasses);
		appRef.attachView(componentRef.hostView);
		// Elements inside inject from it, as in a template
		const elementComponent = { injector: componentRef.injector, instance: componentRef.instance };
		(element as HTMLElement & ElementComponentHost)[ELEMENT_COMPONENT] = () => elementComponent;

		activated.set(element, {
			key,
			attributeInputs,
			inputNames: new Set(applied.flatMap(({ inputs = [] }) => inputs.map((input) => (typeof input === 'string' ? input : input.name).toLowerCase()))),
			destroy: () => {
				// Angular removes the host element along with its component: put it back where the page has it
				const { parentNode, nextSibling } = element;
				delete (element as Partial<ElementComponentHost>)[ELEMENT_COMPONENT];
				componentRef.destroy();
				// Ready to be activated again
				element.replaceChildren(...content);
				element.className = pageClasses.join(' ');
				if (parentNode && element.parentNode !== parentNode) {
					parentNode.insertBefore(element, nextSibling?.parentNode === parentNode ? nextSibling : null);
				}
			},
		});
	};

	const deactivate = (element: HTMLElement) => {
		activated.get(element)?.destroy();
		activated.delete(element);
	};

	// Removed elements: checked once the mutations are done, so that an element moved elsewhere is kept
	const deactivateRemoved = () =>
		queueMicrotask(() =>
			[...activated.keys()].forEach((element) => {
				if (!element.isConnected) {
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
		const entry = activated.get(element);
		const attributeInput = entry?.attributeInputs.get(name);
		const value = element.getAttribute(name);
		if (attributeInput && value !== null) {
			attributeInput.value.set(transformValue(attributeInput.input, value, injector));
		} else if (hostAttributes.has(name) || entry?.inputNames.has(name)) {
			// An attribute host or an input added or removed: bindings are set once, the component is created again
			activate(element, true);
		}
	};

	const start = () => {
		activateWithin(document.body);
		new MutationObserver((mutations) => {
			mutations.forEach((mutation) => {
				if (mutation.type === 'attributes' && mutation.target instanceof HTMLElement) {
					onAttributeChange(mutation.target, mutation.attributeName!);
				}
				mutation.addedNodes.forEach((node) => node instanceof HTMLElement && activateWithin(node));
			});
			if (mutations.some((mutation) => mutation.removedNodes.length > 0)) {
				deactivateRemoved();
			}
		}).observe(document.body, { childList: true, subtree: true, attributes: true });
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
	return transformValue(input, value, injector) != null;
}

function transformValue(input: AttributeHostInput, value: unknown, injector: EnvironmentInjector): unknown {
	return input.transform ? input.transform(value, injector) : value;
}

/**
 * The value of an input given by the page, as a property of the element or else as an attribute, kept in a signal.
 * The property stays settable by the page afterwards, unless it is a native one (`disabled`), set through the attribute.
 */
function bindInput(element: HTMLElement, input: AttributeHostInput, injector: EnvironmentInjector): { value: WritableSignal<unknown>; fromAttribute: boolean } | null {
	const properties = element as unknown as Record<string, unknown>;
	const isOwnProperty = Object.hasOwn(element, input.name);
	if (!isOwnProperty && !element.hasAttribute(input.name)) {
		// Not given: the input keeps its default value
		return null;
	}
	// The value given by the page, read again if the element is activated again
	let pageValue = isOwnProperty ? properties[input.name] : element.getAttribute(input.name);
	const value = signal(transformValue(input, pageValue, injector));
	if (isOwnProperty || !(input.name in element)) {
		delete properties[input.name];
		Object.defineProperty(element, input.name, {
			get: () => pageValue,
			set: (newValue: unknown) => {
				pageValue = newValue;
				value.set(transformValue(input, newValue, injector));
			},
			configurable: true,
		});
	}
	return { value, fromAttribute: !isOwnProperty };
}
