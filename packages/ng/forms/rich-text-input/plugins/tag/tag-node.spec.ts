import { Component, inject, ViewContainerRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { $generateNodesFromDOM } from '@lexical/html';
import { $cloneWithProperties, $createParagraphNode, $getNodeByKey, $getRoot, $isElementNode, createEditor, EditorState, LexicalEditor, NodeKey, ParagraphNode } from 'lexical';
import { NodeViews } from '../../utils';
import { $createTagNode, $isTagNode, TagNode } from './tag-node';

@Component({ template: '', providers: [NodeViews] })
class HostComponent {
	readonly viewContainerRef = inject(ViewContainerRef);
	readonly nodeViews = inject(NodeViews);
}

describe(TagNode.name, () => {
	let editor: LexicalEditor;
	let container: HTMLElement;
	let viewContainerRef: ViewContainerRef;
	let fixture: ComponentFixture<HostComponent>;
	let tagKey: NodeKey;
	let unregister: () => void;

	beforeEach(() => {
		fixture = TestBed.createComponent(HostComponent);
		viewContainerRef = fixture.componentInstance.viewContainerRef;
		container = document.createElement('div');
		container.contentEditable = 'true';
		document.body.appendChild(container);
		editor = createEditor({
			nodes: [TagNode],
			onError: (error) => {
				throw error;
			},
		});
		editor.setRootElement(container);
		unregister = fixture.componentInstance.nodeViews.registerCleanup(editor, TagNode);
	});

	afterEach(() => {
		unregister();
		container.remove();
	});

	function insertTag(): EditorState {
		editor.update(
			() => {
				const paragraph = $createParagraphNode();
				const tag = $createTagNode('tag1', viewContainerRef, 'Tag 1');
				tagKey = tag.getKey();
				paragraph.append(tag);
				$getRoot().append(paragraph);
			},
			{ discrete: true },
		);
		fixture.detectChanges();
		return editor.getEditorState();
	}

	function clear(): void {
		editor.update(() => $getRoot().clear(), { discrete: true });
	}

	function getChips(): HTMLElement[] {
		return Array.from(container.querySelectorAll<HTMLElement>('.chip'));
	}

	it('should render the tag as a chip', () => {
		insertTag();

		expect(getChips()).toHaveLength(1);
		expect(getChips()[0].firstChild?.textContent).toBe('Tag 1');
	});

	it('should destroy the chip component when the tag is removed', () => {
		insertTag();
		const chip = getChips()[0];

		clear();

		expect(getChips()).toHaveLength(0);
		expect(chip.isConnected).toBe(false);
	});

	it('should render a new chip when a removed tag is restored (undo)', () => {
		const stateWithTag = insertTag();
		clear();

		// Restoring a previous state reuses the same node instance, as the history plugin does on undo
		editor.setEditorState(stateWithTag);
		editor.update(() => {}, { discrete: true });

		expect(getChips()).toHaveLength(1);
		expect(getChips()[0].firstChild?.textContent).toBe('Tag 1');
	});

	it('should still allow removing the tag from a restored chip', () => {
		const stateWithTag = insertTag();
		clear();
		editor.setEditorState(stateWithTag);
		editor.update(() => {}, { discrete: true });
		fixture.detectChanges();

		getChips()[0].querySelector('button')?.click();
		editor.update(() => {}, { discrete: true });

		expect(getChips()).toHaveLength(0);
	});

	it('should not duplicate the label when the tag DOM is recreated', () => {
		insertTag();

		editor.update(() => ($getNodeByKey(tagKey) as TagNode).setTagDescription('Tag one'), { discrete: true });

		expect(getChips()).toHaveLength(1);
		expect(getChips()[0].firstChild?.textContent).toBe('Tag one');
		expect(getChips()[0].textContent).not.toContain('Tag 1');
	});

	it('should keep its fields when cloned', () => {
		let clone: Pick<TagNode, 'getTagKey' | 'getTagDescription' | 'getDisabled' | 'getViewContainerRef'> | undefined;
		editor.update(() => (clone = $cloneWithProperties($createTagNode('tag1', viewContainerRef, 'Tag 1').setDisabled(true))), { discrete: true });

		expect(clone?.getTagKey()).toBe('tag1');
		expect(clone?.getTagDescription()).toBe('Tag 1');
		expect(clone?.getDisabled()).toBe(true);
		expect(clone?.getViewContainerRef()).toBe(viewContainerRef);
	});

	it('should import a tag from HTML text', () => {
		let tagKeys: string[] = [];
		editor.update(
			() => {
				const dom = new DOMParser().parseFromString('<p>Hello {{name}}!</p>', 'text/html');
				const nodes = $generateNodesFromDOM(editor, dom).flatMap((node) => ($isElementNode(node) ? node.getChildren() : [node]));
				tagKeys = nodes.filter($isTagNode).map((tag) => tag.getTagKey());
			},
			{ discrete: true },
		);

		expect(tagKeys).toEqual(['name']);
	});

	describe('JSON', () => {
		function exportTag(createTag: () => TagNode): unknown {
			let tagJSON: unknown;
			editor.update(() => (tagJSON = createTag().exportJSON()), { discrete: true });
			return JSON.parse(JSON.stringify(tagJSON));
		}

		function importTag(serializedTag: object): Pick<TagNode, 'getTagKey' | 'getTagDescription' | 'getDisabled'> {
			const state = editor.parseEditorState({
				root: {
					type: 'root',
					version: 1,
					children: [{ type: 'paragraph', version: 1, children: [serializedTag] }],
				},
			} as never);
			return state.read(() => ($getRoot().getFirstChildOrThrow() as ParagraphNode).getFirstChildOrThrow() as TagNode);
		}

		it('should export the tag fields', () => {
			expect(exportTag(() => $createTagNode('tag1', undefined, 'Tag 1').setDisabled(true))).toEqual({
				type: 'tag',
				version: 1,
				tagKey: 'tag1',
				tagDescription: 'Tag 1',
				disabled: true,
			});
			expect(exportTag(() => $createTagNode('tag1'))).toEqual({ type: 'tag', version: 1, tagKey: 'tag1', disabled: false });
		});

		it('should import the tag fields', () => {
			const tag = importTag({ type: 'tag', version: 1, tagKey: 'tag1', tagDescription: 'Tag 1', disabled: true });

			expect(tag.getTagKey()).toBe('tag1');
			expect(tag.getTagDescription()).toBe('Tag 1');
			expect(tag.getDisabled()).toBe(true);
		});

		it('should import a tag without optional fields', () => {
			const tag = importTag({ type: 'tag', version: 1, tagKey: 'tag1' });

			expect(tag.getTagKey()).toBe('tag1');
			expect(tag.getTagDescription()).toBe('');
			expect(tag.getDisabled()).toBe(false);
		});
	});
});
