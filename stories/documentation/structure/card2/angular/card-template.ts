export interface CardTemplateArgs {
	heading: string;
	content: string;
	action: 'link' | 'button';
	disabled: boolean;
}

export const defaultCardArgs: CardTemplateArgs = { heading: 'Title', content: 'Card content', action: 'link', disabled: false };

/**
 * Template of a `lu-card`, shared by the Card and CardWrapper stories.
 * `attributes` and `headerStart` are inserted as is: inputs of the card, and content projected before the title.
 */
export function getCardTemplate({ heading, content, action, disabled }: CardTemplateArgs, attributes = '', headerStart = ''): string {
	const hrefAttr = disabled ? '' : ' href="#"';
	const disabledAttr = disabled ? ' disabled' : '';
	const actionTemplate = action === 'button' ? `<button type="button" luCardAction${disabledAttr}>${heading}</button>` : `<a${hrefAttr} luCardAction>${heading}</a>`;
	const headerStartTemplate = headerStart
		? `
	${headerStart}`
		: '';
	const contentTemplate = content
		? `
	${content}`
		: '';
	return `<lu-card${attributes}>${headerStartTemplate}
	${actionTemplate}${contentTemplate}
</lu-card>`;
}
