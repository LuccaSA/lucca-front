import { Injectable } from '@angular/core';
import { Klass, LexicalEditor, LexicalNode, NodeKey } from 'lexical';

/**
 * Angular views rendered by the nodes of a plugin, provided by its component: nodes reach it through the injector of its ViewContainerRef.
 * Not stored on the nodes, as Lexical clones them, reuses old instances on undo and removes some without calling remove().
 */
@Injectable()
export class NodeViews {
	readonly #views = new Map<NodeKey, Map<HTMLElement, { destroy(): void }>>();

	track(nodeKey: NodeKey, element: HTMLElement, view: { destroy(): void }): void {
		let views = this.#views.get(nodeKey);
		if (!views) {
			views = new Map();
			this.#views.set(nodeKey, views);
		}
		views.set(element, view);
	}

	/** Destroy the views of nodes of this class that are no longer in the editor DOM, once Lexical has reconciled it. */
	registerCleanup(editor: LexicalEditor, klass: Klass<LexicalNode>): () => void {
		return editor.registerMutationListener(klass, (mutations) => {
			mutations.forEach((_mutation, nodeKey) => this.#destroyStaleViews(editor, nodeKey));
		});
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
