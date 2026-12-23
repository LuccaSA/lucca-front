import { reflectComponentType, type Type } from '@angular/core';
import type { Decorator, StoryContext } from '@storybook/angular-vite';
import { emitTransformCode, useEffect } from 'storybook/preview-api';

const snippets = new Map<string, string>();

const formatValue = (value: unknown): string => {
	if (typeof value === 'string') {
		return `'${value.replace(/'/g, "\\'")}'`;
	}
	if (Array.isArray(value)) {
		return `[${value.map(formatValue).join(', ')}]`;
	}
	if (value && typeof value === 'object') {
		const entries = Object.entries(value).map(([key, item]) => `${/^([A-Za-z_$][\w$]*|\d+)$/.test(key) ? key : formatValue(key)}: ${formatValue(item)}`);
		return `{${entries.join(', ')}}`;
	}
	return String(value);
};

const componentSnippet = (component: Type<unknown>, props: Record<string, unknown> = {}) => {
	const mirror = reflectComponentType(component);
	if (!mirror) {
		return undefined;
	}
	const element = mirror.selector.split(',')[0].trim();
	const bindings = [
		...mirror.inputs.filter(({ templateName }) => templateName in props).map(({ templateName }) => `[${templateName}]="${formatValue(props[templateName])}"`),
		...mirror.outputs.filter(({ templateName }) => templateName in props).map(({ templateName }) => `(${templateName})="${templateName}($event)"`),
	];
	return `<${[element, ...bindings].join(' ')}></${element}>`;
};

/**
 * Captures the template each story renders, as the Storybook 10 source decorator did: the docgen server of Storybook 11
 * cannot read a template built in a `render` function and falls back to the story object instead. Emitting it makes the
 * docs re-run `transformSourceSnippet`, so the snippet follows the controls.
 */
export const captureSourceSnippet: Decorator = (storyFn, context) => {
	const story = storyFn();
	const snippet = (context.component && !story.userDefinedTemplate ? componentSnippet(context.component, story.props) : story.template)?.replaceAll('\t', '    ');
	useEffect(() => {
		if (snippet !== undefined && snippet !== snippets.get(context.id)) {
			snippets.set(context.id, snippet);
			void emitTransformCode(snippet, context);
		}
	});
	return story;
};

/** `docs.source.transform`: the template the story rendered, or the story source until it has rendered one. */
export const transformSourceSnippet = (code: string, context: StoryContext) => snippets.get(context.id) ?? code;
