import { LinkAttributes, LinkNode } from '@lexical/link';
import { DOMExportOutput, EditorConfig, ElementDOMSlot, LexicalEditor, type NodeKey } from 'lexical';
import { renderLexicalNodeView } from '../../utils';

export class PopoverLinkNode extends LinkNode {
	override $config() {
		return this.config('popoverlink', { extends: LinkNode });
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

export function $createPopoverLinkNode(url?: string, attributes?: LinkAttributes, key?: NodeKey): PopoverLinkNode {
	return new PopoverLinkNode(url, attributes, key);
}

export function $isPopoverLinkNode(node: LinkNode | null | undefined): node is PopoverLinkNode {
	return node instanceof PopoverLinkNode;
}
