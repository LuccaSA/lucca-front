import { $generateNodesFromDOM } from '@lexical/html';
import { $cloneWithProperties, $getRoot, $isElementNode, createEditor, LexicalEditor, ParagraphNode } from 'lexical';
import { $createTagNode, $isTagNode, TagNode } from './tag-node';

describe(TagNode.name, () => {
	let editor: LexicalEditor;

	beforeEach(() => {
		editor = createEditor({
			nodes: [TagNode],
			onError: (error) => {
				throw error;
			},
		});
	});

	it('should keep its fields when cloned', () => {
		let clone: Pick<TagNode, 'getTagKey' | 'getTagDescription' | 'getDisabled'> | undefined;
		editor.update(() => (clone = $cloneWithProperties($createTagNode('tag1', 'Tag 1').setDisabled(true))), { discrete: true });

		expect(clone?.getTagKey()).toBe('tag1');
		expect(clone?.getTagDescription()).toBe('Tag 1');
		expect(clone?.getDisabled()).toBe(true);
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
			expect(exportTag(() => $createTagNode('tag1', 'Tag 1').setDisabled(true))).toEqual({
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
