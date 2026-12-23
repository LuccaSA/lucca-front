import { $createParagraphNode, $createRangeSelection, $createTextNode, $getRoot, $setSelection, createEditor, LexicalEditor } from 'lexical';
import { CLEAR_FORMAT, registerClearFormat } from './clear-format.command';

describe('CLEAR_FORMAT', () => {
	let editor: LexicalEditor;

	beforeEach(() => {
		editor = createEditor({
			onError: (error) => {
				throw error;
			},
		});
		editor.setRootElement(document.createElement('div'));
		registerClearFormat(editor);
	});

	function clearFormat(anchorOffset: number, focusOffset: number): { text: string; format: number }[] {
		editor.update(
			() => {
				const text = $createTextNode('hello world').setFormat('bold');
				$getRoot().clear().append($createParagraphNode().append(text));
				const selection = $createRangeSelection();
				selection.anchor.set(text.getKey(), anchorOffset, 'text');
				selection.focus.set(text.getKey(), focusOffset, 'text');
				$setSelection(selection);
				editor.dispatchCommand(CLEAR_FORMAT, undefined);
			},
			{ discrete: true },
		);
		return editor.getEditorState().read(() =>
			$getRoot()
				.getAllTextNodes()
				.map((node) => ({ text: node.getTextContent(), format: node.getFormat() })),
		);
	}

	it('should clear the format of the selected part of a text only', () => {
		expect(clearFormat(2, 5)).toEqual([
			{ text: 'he', format: 1 },
			{ text: 'llo', format: 0 },
			{ text: ' world', format: 1 },
		]);
	});

	it('should clear the format of a selection starting the text', () => {
		expect(clearFormat(0, 5)).toEqual([
			{ text: 'hello', format: 0 },
			{ text: ' world', format: 1 },
		]);
	});
});
