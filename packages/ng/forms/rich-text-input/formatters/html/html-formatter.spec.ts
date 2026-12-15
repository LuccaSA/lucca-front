/**
 * DOMPurify relies on DOM APIs that happy-dom does not implement faithfully (it lets `<script>` through and drops
 * block-level elements), so these tests run on jsdom to exercise the real sanitization.
 *
 * @vitest-environment jsdom
 */
import { LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import { HeadingNode } from '@lexical/rich-text';
import { $createParagraphNode, $createTextNode, $getRoot, createEditor, LexicalEditor } from 'lexical';
import { HtmlFormatter } from './html-formatter';

describe(HtmlFormatter.name, () => {
	// Do not mock LexicalEditor: the conversion between the value and the editor content is the behaviour under test
	let editor: LexicalEditor;
	let root: HTMLElement;
	let formatter: HtmlFormatter;
	let unregister: () => void;

	function parse(html: string): void {
		editor.update(() => formatter.parse(editor, html), { discrete: true });
	}

	beforeEach(() => {
		root = document.createElement('div');
		root.contentEditable = 'true';
		document.body.appendChild(root);
		editor = createEditor({
			// Same text classes as the rich text input: they must not end up in the value
			theme: { text: { bold: 'pr-u-fontWeightBold', italic: 'pr-u-fontStyleItalic', strikethrough: 'pr-u-textDecorationLineThrough', underline: 'pr-u-textDecorationUnderline' } },
			nodes: [HeadingNode, ListNode, ListItemNode, LinkNode],
			onError: (error) => {
				throw error;
			},
		});
		editor.setRootElement(root);
		formatter = new HtmlFormatter();
		unregister = formatter.registerTextPlugin(editor);
	});

	afterEach(() => {
		unregister();
		root.remove();
	});

	describe('value', () => {
		it.each([
			['text styles', '<p><b><strong>Carrots</strong></b><span> </span><i><em>leeks</em></i><span> </span><s><span>beans</span></s><span> </span><u><span>peas</span></u></p>'],
			['heading', '<h2><span>Vegetable garden</span></h2>'],
			['bulleted list', '<ul><li value="1"><span>Carrots</span></li><li value="2"><span>Leeks</span></li></ul>'],
			['numbered list', '<ol><li value="1"><span>Carrots</span></li><li value="2"><span>Leeks</span></li></ol>'],
			['link', '<p><a href="https://example.org/seeds"><span>Seeds</span></a></p>'],
			['line break', '<p><span>Carrots</span><br><span>Leeks</span></p>'],
			['paragraphs', '<p><span>Carrots</span></p><p><span>Leeks</span></p>'],
		])('should give the %s of the value back unchanged', (_, html) => {
			// Act
			parse(html);

			// Assert
			expect(formatter.format(editor)).toBe(html);
		});

		it('should not put the inline styles and classes of the editor in the value', () => {
			// Arrange
			editor.update(
				() => {
					const paragraph = $createParagraphNode();
					paragraph.append($createTextNode('Plant '), $createTextNode('carrots').toggleFormat('bold'));
					$getRoot().clear().append(paragraph);
				},
				{ discrete: true },
			);

			// Act
			const value = formatter.format(editor);

			// Assert
			expect(root.querySelector('.pr-u-fontWeightBold')).not.toBeNull();
			expect(value).toBe('<p><span>Plant </span><b><strong>carrots</strong></b></p>');
		});
	});

	describe('sanitization', () => {
		it.each([
			['a script', '<p>Carrots<script>alert(1)</script></p>'],
			['an event handler', '<p onclick="alert(1)">Carrots</p>'],
			['an image with an event handler', '<p><img src="x" onerror="alert(1)">Carrots</p>'],
		])('should drop %s from the value', (_, html) => {
			// Act
			parse(html);

			// Assert
			expect(root.innerHTML).not.toMatch(/script|alert/);
			expect(formatter.format(editor)).toBe('<p><span>Carrots</span></p>');
		});

		it('should not keep a javascript: link', () => {
			// Act
			parse('<p><a href="javascript:alert(1)">Seeds</a></p>');

			// Assert
			expect(root.innerHTML).not.toContain('javascript:');
			expect(formatter.format(editor)).not.toContain('javascript:');
		});

		it('should ignore the inline styles and classes of the value', () => {
			// Act
			parse('<p style="text-align: center" class="highlight"><span style="font-weight: bold">Carrots</span></p>');

			// Assert
			const paragraph = root.querySelector('p')!;
			expect(paragraph.style.textAlign).toBe('');
			expect(paragraph.classList.contains('highlight')).toBe(false);
			expect(root.querySelector('.pr-u-fontWeightBold')).toBeNull();
			expect(paragraph.textContent).toBe('Carrots');
		});
	});
});
