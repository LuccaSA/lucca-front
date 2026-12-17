/**
 * Docgen middleware (see `experimental_docgenProvider` in main.ts). The Angular docgen types an input with a
 * `booleanAttribute` or `numberAttribute` transform by what it accepts (`boolean | \`${boolean}\` | ""`), which it cannot
 * map to a Storybook type: Controls then shows a JSON editor. Type those inputs as `boolean` or `number` again.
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
			const summary = argType.type?.name === 'other' ? argType.table?.type?.summary : undefined;
			const type = isUnionOf(summary, BOOLEAN_MEMBERS, 'boolean')
				? 'boolean'
				: isUnionOf(summary, NUMBER_MEMBERS, 'number')
					? 'number'
					: undefined;
			return [name, type ? { ...argType, type: { name: type } } : argType];
		}),
	);

export const createDocgenProvider = () => (next) => async (input) => {
	const payload = await next(input);
	if (!payload) {
		return payload;
	}
	return {
		...payload,
		argTypes: retype(payload.argTypes),
		...(payload.subcomponents && {
			subcomponents: Object.fromEntries(
				Object.entries(payload.subcomponents).map(([name, sub]) => [name, { ...sub, argTypes: retype(sub.argTypes) }]),
			),
		}),
	};
};
