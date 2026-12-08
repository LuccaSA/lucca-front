import { $createListItemNode, $createListNode, ListItemNode, ListNode } from '@lexical/list';
import { registerRichText } from '@lexical/rich-text';
import { mergeRegister } from '@lexical/utils';
import { $createParagraphNode, $createTextNode, $getRoot, createEditor, KEY_ENTER_COMMAND, LexicalEditor } from 'lexical';
import { registerListsGlobal } from './list-format.command';

describe('registerListsGlobal', () => {
	// Do not mock LexicalEditor: the command handlers are the behaviour under test
	let editor: LexicalEditor;
	let root: HTMLElement;
	let unregister: () => void;

	beforeEach(() => {
		root = document.createElement('div');
		root.contentEditable = 'true';
		document.body.appendChild(root);
		editor = createEditor({
			nodes: [ListNode, ListItemNode],
			onError: (error) => {
				throw error;
			},
		});
		editor.setRootElement(root);
		unregister = mergeRegister(registerRichText(editor), registerListsGlobal(editor));
	});

	afterEach(() => {
		unregister();
		root.remove();
	});

	function pressShiftEnter(): KeyboardEvent {
		const event = new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, cancelable: true });
		editor.update(() => editor.dispatchCommand(KEY_ENTER_COMMAND, event), { discrete: true });
		return event;
	}

	describe('Shift+Enter', () => {
		it('should add a list item instead of a line break inside a list, as Markdown has no line break in a list item', () => {
			// Arrange
			editor.update(
				() => {
					const item = $createListItemNode().append($createTextNode('Carrots'));
					$getRoot().clear().append($createListNode('bullet').append(item));
					item.selectEnd();
				},
				{ discrete: true },
			);

			// Act
			const event = pressShiftEnter();

			// Assert
			expect(event.defaultPrevented).toBe(true);
			const items = root.querySelectorAll('li');
			expect(items).toHaveLength(2);
			expect(items[0].querySelector('br')).toBeNull();
			expect(items[0].textContent).toBe('Carrots');
		});

		it('should keep adding a line break outside a list', () => {
			// Arrange
			editor.update(
				() => {
					const paragraph = $createParagraphNode().append($createTextNode('Carrots'));
					$getRoot().clear().append(paragraph);
					paragraph.selectEnd();
				},
				{ discrete: true },
			);

			// Act
			pressShiftEnter();

			// Assert
			expect(root.querySelectorAll('p')).toHaveLength(1);
			expect(root.querySelector('p br')).not.toBeNull();
		});
	});
});
