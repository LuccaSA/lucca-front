import { EmbeddedViewRef } from '@angular/core';
import { Klass, LexicalEditor, LexicalNode, NodeKey } from 'lexical';

// Link views per editor and node key. Not stored on the nodes: Lexical clones them and removes some without calling remove().
const linkViews = new WeakMap<LexicalEditor, Map<NodeKey, Set<EmbeddedViewRef<unknown>>>>();

function getLinkViews(editor: LexicalEditor): Map<NodeKey, Set<EmbeddedViewRef<unknown>>> {
	let views = linkViews.get(editor);
	if (!views) {
		views = new Map();
		linkViews.set(editor, views);
	}
	return views;
}

export function trackLinkView(editor: LexicalEditor, nodeKey: NodeKey, view: EmbeddedViewRef<unknown>): void {
	const views = getLinkViews(editor);
	if (!views.has(nodeKey)) {
		views.set(nodeKey, new Set());
	}
	views.get(nodeKey)?.add(view);
}

/** Destroy the views of a link node that are no longer in the editor DOM. */
function destroyStaleLinkViews(editor: LexicalEditor, nodeKey: NodeKey): void {
	const views = getLinkViews(editor);
	const refs = views.get(nodeKey);
	if (!refs) {
		return;
	}
	const currentElement = editor.getElementByKey(nodeKey);
	refs.forEach((ref) => {
		if (ref.rootNodes[0] !== currentElement) {
			ref.destroy();
			refs.delete(ref);
		}
	});
	if (refs.size === 0) {
		views.delete(nodeKey);
	}
}

/** Destroy stale link views once Lexical has reconciled the DOM. */
export function registerLinkViewsCleanup(editor: LexicalEditor, klass: Klass<LexicalNode>): () => void {
	return editor.registerMutationListener(klass, (mutations) => {
		mutations.forEach((_mutation, nodeKey) => destroyStaleLinkViews(editor, nodeKey));
	});
}
