import {
	$createTextNode,
	booleanValue,
	COMMAND_PRIORITY_NORMAL,
	DecoratorNode,
	type DOMConversion,
	type DOMExportOutput,
	type EditorConfig,
	type LexicalEditor,
	type LexicalNode,
	type NodeKey,
	nodeSchema,
	stringValue,
} from 'lexical';

import { renderLexicalNodeView } from '../../utils';

const tagNodeSchema = nodeSchema<TagNode>()({
	tagKey: stringValue(),
	tagDescription: stringValue(),
	disabled: booleanValue(),
});

export class TagNode extends DecoratorNode<string> {
	#tagKey: string;
	#tagDescription?: string;
	#disabled: boolean;
	constructor(tagKey = '', tagDescription?: string, disabled = false, key?: NodeKey) {
		super(key);
		this.#tagKey = tagKey;
		this.#tagDescription = tagDescription;
		this.#disabled = disabled;
	}

	getDisabled(): boolean {
		return this.#disabled;
	}

	setDisabled(disabled: boolean): this {
		const self = this.getWritable();
		self.#disabled = disabled;
		return self;
	}

	getTagKey(): string {
		return this.#tagKey;
	}

	setTagKey(tagKey: string): this {
		const self = this.getWritable();
		self.#tagKey = tagKey;
		return self;
	}

	getTagDescription(): string | undefined {
		return this.#tagDescription;
	}

	setTagDescription(description: string): this {
		const self = this.getWritable();
		self.#tagDescription = description;
		return self;
	}

	override $config() {
		return this.config('tag', {
			extends: DecoratorNode,
			importDOM: {
				'#text': (domNode: Node) => domConversionFunction(domNode),
			},
			json: tagNodeSchema,
		});
	}

	override afterCloneFrom(prevNode: this): void {
		super.afterCloneFrom(prevNode);
		this.#tagKey = prevNode.#tagKey;
		this.#tagDescription = prevNode.#tagDescription;
		this.#disabled = prevNode.#disabled;
	}

	/**
	 * This method must be implemented but has no purpose outside of react
	 */
	override decorate(): string {
		return this.getTextContent();
	}

	// Editable, the tag plugin renders it as a chip; read-only, it shows its description.
	override createDOM(_config: EditorConfig, editor: LexicalEditor): HTMLElement {
		if (!editor.isEditable()) {
			return createSpan(this.#tagDescription ?? this.#tagKey);
		}
		return renderLexicalNodeView(this, editor) ?? createSpan(this.getTextContent());
	}

	override updateDOM(prevNode: TagNode, _dom: HTMLElement, _config: EditorConfig): boolean {
		return this.#tagDescription !== prevNode.#tagDescription || this.#tagKey !== prevNode.#tagKey || this.#disabled !== prevNode.#disabled;
	}

	override exportDOM(): DOMExportOutput {
		const element = document.createTextNode(this.getTextContent());
		return { element };
	}

	override getTextContent(): string {
		// node must have text content or it will be ignored when formatting
		return `{{${this.#tagKey}}}`;
	}
}

function createSpan(text: string): HTMLElement {
	const span = document.createElement('span');
	span.textContent = text;
	return span;
}

function domConversionFunction(domNode: Node): DOMConversion {
	const html = domNode.textContent ?? '';

	const regex = /\{\{(?:.*?)\}\}/gu;
	const convertedParts: LexicalNode[] = [];
	const matches = html.match(regex);

	if (matches) {
		// Diviser le contenu en parties de texte et de balises
		const otherText = html.split(regex);
		matches.forEach((match, index) => {
			convertedParts.push($createTextNode(otherText[index]));
			// Traiter le tag
			const tagContent = match.replace(/\{\{|\}\}/gu, '').trim();
			convertedParts.push($createTagNode(tagContent));

			if (index === matches.length - 1) {
				convertedParts.push($createTextNode(otherText[index + 1]));
			}
		});
	} else {
		convertedParts.push($createTextNode(html));
	}

	return {
		// La fonction de conversion reçoit le nœud DOM et doit retourner un nœud Lexical
		conversion: () => ({
			node: convertedParts,
		}),

		// Priorité (plus le nombre est élevé, plus la conversion est prioritaire)
		priority: COMMAND_PRIORITY_NORMAL,
	};
}

export function $createTagNode(key = '', description?: string): TagNode {
	return new TagNode(key, description);
}

export function $isTagNode(node: LexicalNode | null | undefined): node is TagNode {
	return node instanceof TagNode;
}
