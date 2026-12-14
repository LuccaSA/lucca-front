import { $getSelection, $isRangeSelection, COMMAND_PRIORITY_NORMAL, createCommand, INSERT_PARAGRAPH_COMMAND, KEY_ENTER_COMMAND, LexicalEditor, SELECTION_CHANGE_COMMAND } from 'lexical';
import { $handleListInsertParagraph, $insertList, $removeList, ListNode, ListType } from '@lexical/list';
import { $getNearestNodeOfType, mergeRegister } from '@lexical/utils';
import { $isValueWrite, getSelectedNode } from '../../utils';

export const FORMAT_LIST = createCommand<ListType>('FORMAT_LIST');

export function registerListsGlobal(editor: LexicalEditor) {
	return mergeRegister(
		editor.registerCommand(
			FORMAT_LIST,
			(type) => {
				const selection = $getSelection();
				if ($isRangeSelection(selection)) {
					const node = getSelectedNode(selection);
					const parent = $getNearestNodeOfType(node, ListNode);
					if (parent && parent.getListType() === type) {
						$removeList();
					} else if (parent) {
						parent.setListType(type);
						editor.dispatchCommand(SELECTION_CHANGE_COMMAND, undefined);
					} else {
						$insertList(type);
					}
				}
				return true;
			},
			COMMAND_PRIORITY_NORMAL,
		),
		// end list with enter key on an empty list item node
		editor.registerCommand(INSERT_PARAGRAPH_COMMAND, () => $handleListInsertParagraph(), COMMAND_PRIORITY_NORMAL),
		// Shift+Enter (soft line break) inside a list cannot be represented in Markdown,
		// so redirect it to a new list item, matching the plain Enter behaviour.
		editor.registerCommand(
			KEY_ENTER_COMMAND,
			(event) => {
				if (!event?.shiftKey) {
					return false;
				}
				const selection = $getSelection();
				if (!$isRangeSelection(selection)) {
					return false;
				}
				const parent = $getNearestNodeOfType(getSelectedNode(selection), ListNode);
				if (!parent) {
					return false;
				}
				event.preventDefault();
				return editor.dispatchCommand(INSERT_PARAGRAPH_COMMAND, undefined);
			},
			COMMAND_PRIORITY_NORMAL,
		),
	);
}

export function registerListsSelectionChange(editor: LexicalEditor, type: ListType, onselectionchange: (isList: boolean) => void) {
	return editor.registerCommand(
		SELECTION_CHANGE_COMMAND,
		() => {
			const selection = $getSelection();
			if ($isRangeSelection(selection) && !$isValueWrite()) {
				const node = getSelectedNode(selection);
				const parent = $getNearestNodeOfType(node, ListNode);
				onselectionchange(Boolean(parent && parent.getListType() === type));
			}
			return false;
		},
		COMMAND_PRIORITY_NORMAL,
	);
}
