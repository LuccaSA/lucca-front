import { $createParagraphNode, $getSelection, $isRangeSelection, $isTextNode, COMMAND_PRIORITY_NORMAL, createCommand, LexicalEditor } from 'lexical';
import { $setBlocksType } from '@lexical/selection';

export const CLEAR_FORMAT = createCommand<void>('CLEAR_FORMAT');

export function registerClearFormat(editor: LexicalEditor) {
	return editor.registerCommand(
		CLEAR_FORMAT,
		() => {
			editor.update(() => {
				const selection = $getSelection();

				if ($isRangeSelection(selection)) {
					const { anchor, focus } = selection;

					selection.getNodes().forEach((node) => {
						if ($isTextNode(node)) {
							// use selection offsets if within current node
							const start = node.getKey() === anchor.key ? anchor.offset : 0;
							const end = node.getKey() === focus.key ? focus.offset : node.getTextContent().length;
							if (start === end) {
								node.setFormat(0);
								node.setStyle('');
							} else {
								const parts = node.splitText(start, end);
								parts[Math.min(start, end) > 0 ? 1 : 0].setFormat(0).setStyle('');
							}
						}
					});
				}
				$setBlocksType(selection, () => $createParagraphNode());
			});

			return true;
		},
		COMMAND_PRIORITY_NORMAL,
	);
}
