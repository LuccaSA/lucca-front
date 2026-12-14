import { LexicalEditor, TextFormatType } from 'lexical';
import { registerSelectionState } from '../../utils';

export function registerFormatSelectionChange(editor: LexicalEditor, format: TextFormatType, onselectionchange: (hasFormat: boolean) => void) {
	return registerSelectionState(editor, (selection) => selection.hasFormat(format), onselectionchange);
}
