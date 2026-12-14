import {
	$createTextNode,
	$getNodeByKey,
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
	SerializedLexicalNode,
	Spread,
	stringValue,
} from 'lexical';

import { ViewContainerRef } from '@angular/core';
import { ChipComponent } from '@lucca-front/ng/chip';
import { NodeViews } from '../../utils';

export type SerializedTagNode = Spread<
	{
		tagKey?: string;
		tagDescription?: string;
		disabled?: boolean;
	},
	SerializedLexicalNode
>;

const tagNodeSchema = nodeSchema<TagNode>()({
	tagKey: stringValue(),
	tagDescription: stringValue(),
	disabled: booleanValue(),
});

export class TagNode extends DecoratorNode<string> {
	#tagKey: string;
	#tagDescription?: string;
	#disabled: boolean;
	#viewContainerRef?: ViewContainerRef;

	setViewContainerRef(vcr: ViewContainerRef): this {
		const self = this.getWritable();
		self.#viewContainerRef = vcr;
		return self;
	}

	getViewContainerRef(): ViewContainerRef | undefined {
		return this.#viewContainerRef;
	}

	constructor(tagKey = '', viewContainerRef?: ViewContainerRef, tagDescription?: string, disabled = false, key?: NodeKey) {
		super(key);
		this.#tagKey = tagKey;
		this.#tagDescription = tagDescription;
		this.#disabled = disabled;
		this.#viewContainerRef = viewContainerRef;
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
		this.#viewContainerRef = prevNode.#viewContainerRef;
	}

	/**
	 * This method must be implemented but has no purpose outside of react
	 */
	override decorate(): string {
		return this.getTextContent();
	}

	override createDOM(_config: EditorConfig, editor: LexicalEditor): HTMLElement {
		if (this.#viewContainerRef) {
			if (!editor.isEditable()) {
				const span = document.createElement('span');
				span.textContent = this.#tagDescription ?? this.#tagKey;
				return span;
			}
			// Always create a new component, stale ones are destroyed by `NodeViews`
			const componentRef = this.#viewContainerRef.createComponent(ChipComponent);
			const nodeKey = this.getKey();

			// Set inputs on the component instance
			componentRef.setInput('unkillable', false);
			componentRef.setInput('palette', 'product');
			componentRef.setInput('disabled', this.#disabled);

			// Get the component's DOM element
			const componentElement = componentRef.location.nativeElement as HTMLElement;
			const textNode = document.createTextNode(this.#tagDescription ?? this.#tagKey);
			componentElement.insertBefore(textNode, componentElement.firstChild);
			componentElement.classList.add('mod-S');
			componentElement.classList.add('richTextField-content-chip');
			this.#viewContainerRef.injector.get(NodeViews).track(nodeKey, componentElement, componentRef);

			// Add click handler ONLY to the delete button, not the whole chip
			componentRef.instance.kill.subscribe(() => {
				editor.update(() => {
					$getNodeByKey(nodeKey)?.remove();
				});
			});

			// Return the component's DOM element
			return componentElement;
		}
		const element = document.createElement('span');
		element.textContent = this.getTextContent();
		return element;
	}

	override updateDOM(prevNode: TagNode, _dom: HTMLElement, _config: EditorConfig): boolean {
		return this.#tagDescription !== prevNode.#tagDescription || this.#tagKey !== prevNode.#tagKey || this.#disabled !== prevNode.#disabled || this.#viewContainerRef !== prevNode.#viewContainerRef;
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

export function $createTagNode(key = '', viewContainerRef?: ViewContainerRef, description?: string): TagNode {
	return new TagNode(key, viewContainerRef, description);
}

export function $isTagNode(node: LexicalNode | null | undefined): node is TagNode {
	return node instanceof TagNode;
}
