import { LexicalEditor, TextFormatType } from 'lexical';
import { registerSelectionStateListener } from '../../utils';

export function registerFormatSelectionChange(editor: LexicalEditor, format: TextFormatType, onselectionchange: (hasFormat: boolean) => void) {
	return registerSelectionStateListener(editor, (selection) => selection.hasFormat(format), onselectionchange);
}
