import { $createParagraphNode, $getSelection, COMMAND_PRIORITY_NORMAL, createCommand, LexicalEditor } from 'lexical';
import { $setBlocksType } from '@lexical/selection';
import { $createHeadingNode } from '@lexical/rich-text';

export const FORMAT_HEADINGS = createCommand<'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'paragraph'>('FORMAT_HEADINGS');

export function registerHeadings(editor: LexicalEditor) {
	return editor.registerCommand(
		FORMAT_HEADINGS,
		(headingSize) => {
			editor.update(() => {
				const selection = $getSelection();
				$setBlocksType(selection, () => {
					if (headingSize === 'paragraph') {
						return $createParagraphNode();
					}
					return $createHeadingNode(headingSize);
				});
			});

			return true;
		},
		COMMAND_PRIORITY_NORMAL,
	);
}
