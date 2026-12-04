/** Where an element an ARIA attribute names sits, relative to the control carrying the attribute. */
export interface LuAriaReference {
	/** The text the element is announced with: `aria-label` first, `aria-hidden` subtrees left out, whitespace collapsed. */
	text: string;
	/** Whether the element lies inside `root`, the element the reading started from. */
	inRoot: boolean;
	/** Whether the element comes before the control in document order. */
	precedesControl: boolean;
}

/** What {@link readAriaReferences} is asked for. */
export interface LuAriaReferencesQuery {
	/** The id-list attribute to follow, such as `aria-describedby`. */
	attribute: string;
	/** A selector for the control inside `root`; `null` when `root` is the control itself. */
	controlSelector: string | null;
}

/**
 * Follows an id-list ARIA attribute of a control and reads each element it names, in the order the
 * attribute lists them. An id that names nothing is skipped, as a screen reader does.
 *
 * Runs in the page, through `locator.evaluate`: resolving the ids against the control's own
 * document keeps it right inside an iframe, and reading the ids and the elements in one go leaves
 * no gap for the component to re-render in between. Playwright serializes this function on its
 * own, so everything it uses is declared inside it.
 */
export function readAriaReferences(root: Element, { attribute, controlSelector }: LuAriaReferencesQuery): LuAriaReference[] {
	const control = controlSelector === null ? root : root.querySelector(controlSelector);
	if (!control) {
		return [];
	}

	const announcedText = (node: Node): string => {
		if (node.nodeType === Node.TEXT_NODE) {
			return node.textContent ?? '';
		}
		if (!(node instanceof Element) || node.getAttribute('aria-hidden') === 'true') {
			return '';
		}
		const ariaLabel = node.getAttribute('aria-label')?.trim();
		if (ariaLabel) {
			return ariaLabel;
		}
		return Array.from(node.childNodes, announcedText).join('');
	};

	const ids = (control.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean);
	return ids.flatMap((id) => {
		const element = control.ownerDocument.getElementById(id);
		if (!element) {
			return [];
		}
		return [
			{
				text: announcedText(element).replace(/\s+/g, ' ').trim(),
				inRoot: root !== control && root.contains(element),
				precedesControl: !!(element.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING),
			},
		];
	});
}
