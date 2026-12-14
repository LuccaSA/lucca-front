import { TemplateRef, ViewContainerRef } from '@angular/core';
import { LinkAttributes, LinkNode } from '@lexical/link';
import { DOMExportOutput, EditorConfig, ElementDOMSlot, LexicalEditor, type NodeKey } from 'lexical';
import { NodeViews } from '../../utils';
import { LinkTemplateContext } from './link-template-context';

export class PopoverLinkNode extends LinkNode {
	#viewContainerRef?: ViewContainerRef;
	#templateRef?: TemplateRef<LinkTemplateContext>;

	setViewContainerRef(vcr: ViewContainerRef): this {
		const self = this.getWritable();
		self.#viewContainerRef = vcr;
		return self;
	}
	getViewContainerRef(): ViewContainerRef | undefined {
		return this.#viewContainerRef;
	}
	setTemplateRef(templateRef: TemplateRef<LinkTemplateContext>): this {
		const self = this.getWritable();
		self.#templateRef = templateRef;
		return self;
	}
	getTemplateRef(): TemplateRef<LinkTemplateContext> | undefined {
		return this.#templateRef;
	}

	override $config() {
		return this.config('popoverlink', { extends: LinkNode });
	}

	constructor(url = '', attributes: LinkAttributes & { viewContainerRef?: ViewContainerRef; templateRef?: TemplateRef<LinkTemplateContext> } = {}, key?: NodeKey) {
		super(url, attributes, key);
		this.#viewContainerRef = attributes.viewContainerRef;
		this.#templateRef = attributes.templateRef;
	}

	override createDOM(config: EditorConfig): HTMLElement {
		if (this.#viewContainerRef && this.#templateRef) {
			const context: LinkTemplateContext = {
				href: this.sanitizeUrl(this.__url),
				title: this.__title ?? undefined,
				target: this.__target ?? undefined,
				key: this.__key,
				isAutoLink: false,
			};
			// Always create a new view, as Lexical injects the link text inside: stale ones are destroyed by `NodeViews`
			const view = this.#viewContainerRef.createEmbeddedView(this.#templateRef, context);
			view.detectChanges();
			const element = view.rootNodes[0] as HTMLElement;
			this.#viewContainerRef.injector.get(NodeViews).track(this.__key, element, view);
			return element;
		}
		return super.createDOM(config);
	}

	override getDOMSlot(element: HTMLElement): ElementDOMSlot {
		return super.getDOMSlot((element.getElementsByClassName('link-text')[0] as HTMLElement) ?? element);
	}

	override updateDOM(prevNode: this): boolean {
		return (
			prevNode.__url !== this.__url ||
			prevNode.__target !== this.__target ||
			prevNode.__rel !== this.__rel ||
			prevNode.__title !== this.__title ||
			this.#templateRef !== prevNode.#templateRef ||
			this.#viewContainerRef !== prevNode.#viewContainerRef
		);
	}

	override exportDOM(editor: LexicalEditor): DOMExportOutput {
		return {
			element: super.createDOM(editor._config),
		};
	}

	override afterCloneFrom(prevNode: this): void {
		super.afterCloneFrom(prevNode);
		this.#viewContainerRef = prevNode.#viewContainerRef;
		this.#templateRef = prevNode.#templateRef;
	}
}

export function $createPopoverLinkNode(
	url?: string,
	attributes?: LinkAttributes & { viewContainerRef?: ViewContainerRef; templateRef?: TemplateRef<LinkTemplateContext> },
	key?: NodeKey,
): PopoverLinkNode {
	return new PopoverLinkNode(url, attributes, key);
}

export function $isPopoverLinkNode(node: LinkNode | null | undefined): node is PopoverLinkNode {
	return node instanceof PopoverLinkNode;
}
