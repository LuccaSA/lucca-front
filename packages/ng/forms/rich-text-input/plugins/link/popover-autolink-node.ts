import { AutoLinkNode, LinkAttributes, LinkNode } from '@lexical/link';
import { DOMExportOutput, EditorConfig, ElementDOMSlot, LexicalEditor, type NodeKey } from 'lexical';
import { renderLexicalNodeView } from '../../utils';

export class PopoverAutoLinkNode extends AutoLinkNode {
	override $config() {
		return this.config('popoverautolink', { extends: AutoLinkNode });
	}

	// LinkNode omits the editor Lexical passes to every node: optional to stay compatible, absent only when called directly.
	override createDOM(config: EditorConfig, editor?: LexicalEditor): HTMLElement {
		return (editor && renderLexicalNodeView(this, editor)) ?? super.createDOM(config);
	}

	override getDOMSlot(element: HTMLElement): ElementDOMSlot {
		return super.getDOMSlot((element.getElementsByClassName('link-text')[0] as HTMLElement) ?? element);
	}

	override updateDOM(prevNode: this): boolean {
		return prevNode.__url !== this.__url || prevNode.__target !== this.__target || prevNode.__rel !== this.__rel || prevNode.__title !== this.__title;
	}

	override exportDOM(editor: LexicalEditor): DOMExportOutput {
		return {
			element: super.createDOM(editor._config),
		};
	}
}

export function $createPopoverAutoLinkNode(url?: string, attributes?: LinkAttributes, key?: NodeKey): PopoverAutoLinkNode {
	return new PopoverAutoLinkNode(url, attributes, key);
}

export function $isPopoverAutoLinkNode(node: LinkNode | null | undefined): node is PopoverAutoLinkNode {
	return node instanceof PopoverAutoLinkNode;
}
