/**
 * Docgen middleware (see `experimental_docgenProvider` in main.ts). The Angular docgen types an input with a
 * `booleanAttribute` or `numberAttribute` transform by what it accepts (`boolean | \`${boolean}\` | ""`), which it cannot
 * map to a Storybook type: Controls then shows a JSON editor. Type those inputs as `boolean` or `number` again, and turn off the
 * control of the other types it cannot map.
 *
 * Members tagged `@deprecated` also move to a `deprecated` category at the end of the list: docgen members come first in
 * the Controls table, in docgen order, so a story cannot push them after its own categories (`translations`…). Their
 * `@deprecated` text moves into the description, prefixed with `[Deprecated]`, instead of the framed block below it.
 */
const BOOLEAN_MEMBERS = new Set(['boolean', '""', '"true"', '"false"', '"null"', '`${boolean}`', 'null', 'undefined']);
const NUMBER_MEMBERS = new Set(['number', '`${number}`', 'null', 'undefined']);

const isUnionOf = (summary, members, required) => {
	const parts = summary?.split('|').map((part) => part.trim());
	return !!parts?.includes(required) && parts.every((part) => members.has(part));
};

const retype = (argTypes) =>
	argTypes &&
	Object.fromEntries(
		Object.entries(argTypes).map(([name, argType]) => {
			const summary = ['other', 'boolean', 'number'].includes(argType.type?.name) ? argType.table?.type?.summary : undefined;
			const type = isUnionOf(summary, BOOLEAN_MEMBERS, 'boolean')
				? 'boolean'
				: isUnionOf(summary, NUMBER_MEMBERS, 'number')
					? 'number'
					: undefined;
			if (type) {
				// Show the type the input reads as, not every string the transform accepts.
				const nullable = summary.split('|').some((part) => ['null', '"null"'].includes(part.trim()));
				return [
					name,
					{
						...argType,
						type: { name: type },
						table: { ...argType.table, type: { ...argType.table.type, summary: nullable ? `${type} | null` : type } },
					},
				];
			}
			// A type the docgen cannot map (`TemplateRef | Type<…>`, a string union alias…) gets an empty JSON editor ("Set object").
			// Storybook infers no control for a `function` type and shows "-": a control the story declares still wins. The table
			// shows `table.type.summary`, not this name. `control: false` would show "Setup controls", and `{ disable: true }` would
			// also turn off a `control: { type: … }` the story declares, since Storybook merges both objects.
			return [name, argType.type?.name === 'other' ? { ...argType, type: { name: 'function' } } : argType];
		}),
	);

const deprecatedLast = (argTypes) => {
	if (!argTypes) {
		return argTypes;
	}
	// The `<model>Change` output the docgen adds for a model has no JSDoc: it follows the model it belongs to.
	const isDeprecated = (argType, name) =>
		argType.table?.jsDocTags?.deprecated != null ||
		(name.endsWith('Change') && argTypes[name.slice(0, -'Change'.length)]?.table?.jsDocTags?.deprecated != null);
	// The table frames the `@deprecated` tag below the description: move its text into the description instead.
	const toDeprecated = (argType) => {
		const { deprecated, ...otherTags } = argType.table?.jsDocTags ?? {};
		if (deprecated == null) {
			return { ...argType, table: { ...argType.table, category: 'deprecated 💀' } };
		}
		const reason = [deprecated].flat().join(' ').trim();
		const description = [`[Deprecated]${reason ? ` ${reason}` : ''}`, argType.description].filter(Boolean).join('\n\n');
		const jsDocTags = Object.keys(otherTags).length > 0 ? otherTags : null;
		return { ...argType, description, table: { ...argType.table, category: 'deprecated 💀', jsDocTags } };
	};
	const entries = Object.entries(argTypes);
	return Object.fromEntries([
		...entries.filter(([name, argType]) => !isDeprecated(argType, name)),
		...entries.filter(([name, argType]) => isDeprecated(argType, name)).map(([name, argType]) => [name, toDeprecated(argType)]),
	]);
};

const enhance = (argTypes) => deprecatedLast(retype(argTypes));

export const createDocgenProvider = () => (next) => async (input) => {
	const payload = await next(input);
	if (!payload) {
		return payload;
	}
	return {
		...payload,
		argTypes: enhance(payload.argTypes),
		...(payload.subcomponents && {
			subcomponents: Object.fromEntries(
				Object.entries(payload.subcomponents).map(([name, sub]) => [name, { ...sub, argTypes: enhance(sub.argTypes) }]),
			),
		}),
	};
};
