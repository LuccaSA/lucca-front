import { $getSelection, $isRangeSelection, ElementNode, LexicalEditor, RangeSelection, TextNode } from 'lexical';
import { $isAtNodeEnd } from '@lexical/selection';

/*!
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */
export function getSelectedNode(selection: RangeSelection): TextNode | ElementNode {
	const anchor = selection.anchor;
	const focus = selection.focus;
	const anchorNode = selection.anchor.getNode();
	const focusNode = selection.focus.getNode();
	if (anchorNode === focusNode) {
		return anchorNode;
	}
	const isBackward = selection.isBackward();
	if (isBackward) {
		return $isAtNodeEnd(focus) ? anchorNode : focusNode;
	} else {
		return $isAtNodeEnd(anchor) ? anchorNode : focusNode;
	}
}

export const INITIAL_UPDATE_TAG = 'initial-update';

/**
 * Read toolbar state from the selection after every update, as Lexical notifies no selection change when only the nodes around it change.
 * Value writes are skipped: the user did not move the caret.
 */
export function registerSelectionStateListener<T>(editor: LexicalEditor, $read: (selection: RangeSelection) => T, onChange: (state: T) => void): () => void {
	return editor.registerUpdateListener(({ editorState, tags }) => {
		if (tags.has(INITIAL_UPDATE_TAG)) {
			return;
		}
		editor.read(editorState, () => {
			const selection = $getSelection();
			if ($isRangeSelection(selection)) {
				onChange($read(selection));
			}
		});
	});
}
