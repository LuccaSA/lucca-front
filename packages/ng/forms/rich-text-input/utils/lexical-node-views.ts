import { Injectable } from '@angular/core';
import { mergeRegister } from '@lexical/utils';
import { Klass, LexicalEditor, LexicalNode, NodeKey } from 'lexical';

/** An Angular view rendered for a node: its root element, given to Lexical, and what destroys it. */
export interface NodeView {
	element: HTMLElement;
	view: { destroy(): void };
}

type NodeRenderer = (node: LexicalNode) => HTMLElement | null;

// Per editor and node type: nodes hold no Angular reference, so cloned, pasted, imported or restored ones render too.
const renderers = new WeakMap<LexicalEditor, Map<string, NodeRenderer>>();

/** From a node's createDOM: the element its plugin renders for it, or null to fall back to a plain one. */
export function renderNodeView(node: LexicalNode, editor: LexicalEditor): HTMLElement | null {
	return renderers.get(editor)?.get(node.getType())?.(node) ?? null;
}

/**
 * Angular views rendered for the nodes of a plugin, provided by its component.
 * The nodes ask for them through `renderNodeView` in createDOM; their exportDOM must not, as nothing would destroy an exported view.
 */
@Injectable()
export class NodeViews {
	readonly #views = new Map<NodeKey, Map<HTMLElement, NodeView['view']>>();

	/** Render the nodes of this class in this editor, and destroy their views once Lexical no longer shows them. */
	register<T extends LexicalNode>(editor: LexicalEditor, klass: Klass<T>, render: (node: T) => NodeView | null): () => void {
		const editorRenderers = renderers.get(editor) ?? new Map<string, NodeRenderer>();
		renderers.set(editor, editorRenderers);
		const type = klass.getType();
		editorRenderers.set(type, (node) => this.#track(node, render(node as T)));

		return mergeRegister(
			() => editorRenderers.delete(type),
			editor.registerMutationListener(klass, (mutations) => {
				mutations.forEach((_mutation, nodeKey) => this.#destroyStaleViews(editor, nodeKey));
			}),
		);
	}

	#track(node: LexicalNode, nodeView: NodeView | null): HTMLElement | null {
		if (!nodeView) {
			return null;
		}
		const views = this.#views.get(node.getKey()) ?? new Map<HTMLElement, NodeView['view']>();
		this.#views.set(node.getKey(), views.set(nodeView.element, nodeView.view));
		return nodeView.element;
	}

	#destroyStaleViews(editor: LexicalEditor, nodeKey: NodeKey): void {
		const views = this.#views.get(nodeKey);
		if (!views) {
			return;
		}
		const currentElement = editor.getElementByKey(nodeKey);
		views.forEach((view, element) => {
			if (element !== currentElement) {
				view.destroy();
				views.delete(element);
			}
		});
		if (views.size === 0) {
			this.#views.delete(nodeKey);
		}
	}
}
