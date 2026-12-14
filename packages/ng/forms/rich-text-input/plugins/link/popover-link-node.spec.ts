import { TemplateRef, ViewContainerRef } from '@angular/core';
import { $generateNodesFromDOM } from '@lexical/html';
import { $isLinkNode, AutoLinkNode, LinkNode } from '@lexical/link';
import { $cloneWithProperties, $getRoot, createEditor, LexicalEditor, LexicalNode, ParagraphNode } from 'lexical';
import { LinkTemplateContext } from './link-template-context';
import { $createPopoverAutoLinkNode, $isPopoverAutoLinkNode, PopoverAutoLinkNode } from './popover-autolink-node';
import { $createPopoverLinkNode, $isPopoverLinkNode, PopoverLinkNode } from './popover-link-node';

const attributes = { rel: 'noopener', target: '_blank', title: 'Lucca' };

describe(PopoverLinkNode.name, () => {
	let editor: LexicalEditor;

	beforeEach(() => {
		editor = createEditor({
			nodes: [
				PopoverLinkNode,
				PopoverAutoLinkNode,
				{ replace: LinkNode, with: (node: LinkNode) => $createPopoverLinkNode(node.getURL(), attributes), withKlass: PopoverLinkNode },
				{ replace: AutoLinkNode, with: (node: AutoLinkNode) => $createPopoverAutoLinkNode(node.getURL(), attributes), withKlass: PopoverAutoLinkNode },
			],
			onError: (error) => {
				throw error;
			},
		});
	});

	function exportLink(createLink: () => LexicalNode): unknown {
		let linkJSON: unknown;
		editor.update(() => (linkJSON = createLink().exportJSON()), { discrete: true });
		return JSON.parse(JSON.stringify(linkJSON));
	}

	function importLink<T>(serializedLink: object, readLink: (link: LinkNode) => T): T {
		const state = editor.parseEditorState({
			root: {
				type: 'root',
				version: 1,
				children: [{ type: 'paragraph', version: 1, children: [serializedLink] }],
			},
		} as never);
		return state.read(() => readLink(($getRoot().getFirstChildOrThrow() as ParagraphNode).getFirstChildOrThrow() as LinkNode));
	}

	const elementFields = { children: [], direction: null, format: '', indent: 0, version: 1 };

	it('should export the link fields', () => {
		expect(exportLink(() => $createPopoverLinkNode('https://lucca.fr', attributes))).toEqual({
			...elementFields,
			type: 'popoverlink',
			url: 'https://lucca.fr',
			...attributes,
		});
		expect(exportLink(() => $createPopoverAutoLinkNode('https://lucca.fr', attributes))).toEqual({
			...elementFields,
			type: 'popoverautolink',
			url: 'https://lucca.fr',
			...attributes,
			isUnlinked: false,
		});
	});

	it('should import the link fields', () => {
		const link = importLink({ ...elementFields, type: 'popoverlink', url: 'https://lucca.fr', ...attributes }, (node) => ({
			isPopover: $isPopoverLinkNode(node),
			url: node.getURL(),
			title: node.getTitle(),
		}));
		const autoLink = importLink({ ...elementFields, type: 'popoverautolink', url: 'https://lucca.fr', ...attributes, isUnlinked: true }, (node) => ({
			isPopover: $isPopoverAutoLinkNode(node),
			isUnlinked: (node as AutoLinkNode).getIsUnlinked(),
		}));

		expect(link).toEqual({ isPopover: true, url: 'https://lucca.fr', title: 'Lucca' });
		expect(autoLink).toEqual({ isPopover: true, isUnlinked: true });
	});

	it('should keep its fields when cloned', () => {
		const viewContainerRef = {} as ViewContainerRef;
		const templateRef = {} as TemplateRef<LinkTemplateContext>;
		const readClone = (link: PopoverLinkNode | PopoverAutoLinkNode) => {
			const clone = $cloneWithProperties(link);
			return { url: clone.getURL(), title: clone.getTitle(), viewContainerRef: clone.getViewContainerRef(), templateRef: clone.getTemplateRef() };
		};
		let clones: unknown[] = [];
		editor.update(
			() => {
				const refs = { ...attributes, viewContainerRef, templateRef };
				clones = [readClone($createPopoverLinkNode('https://lucca.fr', refs)), readClone($createPopoverAutoLinkNode('https://lucca.fr', refs))];
			},
			{ discrete: true },
		);

		const expected = { url: 'https://lucca.fr', title: 'Lucca', viewContainerRef, templateRef };
		expect(clones).toEqual([expected, expected]);
	});

	it('should import an HTML link as a popover link', () => {
		let link: LexicalNode | undefined;
		editor.update(
			() => {
				const dom = new DOMParser().parseFromString('<p><a href="https://lucca.fr">Lucca</a></p>', 'text/html');
				link = $generateNodesFromDOM(editor, dom).flatMap((node) => ($isLinkNode(node) ? [node] : (node as ParagraphNode).getChildren()))[0];
			},
			{ discrete: true },
		);

		expect($isPopoverLinkNode(link as LinkNode)).toBe(true);
	});
});
