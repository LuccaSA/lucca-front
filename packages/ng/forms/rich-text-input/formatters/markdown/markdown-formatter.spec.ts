import { LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import { BOLD_STAR } from '@lexical/markdown';
import { HeadingNode } from '@lexical/rich-text';
import { TagNode } from '@lucca-front/ng/forms/rich-text-input';
import { $createParagraphNode, $getRoot, $getSelection, $isRangeSelection, createEditor, LexicalEditor } from 'lexical';
import { DEFAULT_MARKDOWN_TRANSFORMERS, MarkdownFormatter } from './markdown-formatter';
import { TAGS } from './transformers';

describe(MarkdownFormatter.name, () => {
	// Do not mock LexicalEditor: the conversion between the value and the editor content is the behaviour under test
	let editor: LexicalEditor;
	let root: HTMLElement;
	let unregister: () => void;

	function setUp(formatter = new MarkdownFormatter()): MarkdownFormatter {
		root = document.createElement('div');
		root.contentEditable = 'true';
		document.body.appendChild(root);
		editor = createEditor({
			// Same text classes as the rich text input, so formats can be told apart in the rendered content
			theme: { text: { bold: 'pr-u-fontWeightBold', italic: 'pr-u-fontStyleItalic', strikethrough: 'pr-u-textDecorationLineThrough' } },
			nodes: [HeadingNode, ListNode, ListItemNode, LinkNode, TagNode],
			onError: (error) => {
				throw error;
			},
		});
		editor.setRootElement(root);
		unregister = formatter.registerTextPlugin(editor);
		return formatter;
	}

	function parse(formatter: MarkdownFormatter, markdown: string): void {
		editor.update(() => formatter.parse(editor, markdown), { discrete: true });
	}

	function type(text: string): void {
		editor.update(
			() => {
				const selection = $getSelection();
				if ($isRangeSelection(selection)) {
					selection.insertText(text);
				}
			},
			{ discrete: true },
		);
	}

	afterEach(() => {
		unregister();
		root.remove();
	});

	describe('value', () => {
		it.each([
			['bold', 'Plant **carrots**', '.pr-u-fontWeightBold', 'carrots'],
			['italic', 'Plant *carrots*', '.pr-u-fontStyleItalic', 'carrots'],
			['bold italic', 'Plant ***carrots***', '.pr-u-fontWeightBold.pr-u-fontStyleItalic', 'carrots'],
			['strikethrough', 'Plant ~~carrots~~', '.pr-u-textDecorationLineThrough', 'carrots'],
			['inline code', 'Plant `carrots`', 'code', 'carrots'],
			['level 1 heading', '# Vegetable garden', 'h1', 'Vegetable garden'],
			['level 3 heading', '### Vegetable garden', 'h3', 'Vegetable garden'],
			['bulleted list', '- Carrots\n- Leeks', 'ul', 'CarrotsLeeks'],
			['numbered list', '1. Carrots\n2. Leeks', 'ol', 'CarrotsLeeks'],
			['numbered list starting at 3', '3. Carrots\n4. Leeks', 'ol[start="3"]', 'CarrotsLeeks'],
			['nested list', '- Vegetables\n    - Carrots', 'ul ul', 'Carrots'],
			['link', '[Seeds](https://example.org/seeds)', 'a[href="https://example.org/seeds"]', 'Seeds'],
		])('should render the %s of the value and give it back unchanged', (_, markdown, rendered, text) => {
			// Arrange
			const formatter = setUp();

			// Act
			parse(formatter, markdown);

			// Assert
			expect(root.querySelector(rendered)?.textContent).toBe(text);
			expect(formatter.format(editor)).toBe(markdown);
		});

		it('should keep each line of the value, empty ones included', () => {
			// Arrange
			const formatter = setUp();
			const markdown = 'Carrots\nLeeks\n\nBeans';

			// Act
			parse(formatter, markdown);

			// Assert
			expect([...root.querySelectorAll('p')].map((paragraph) => paragraph.textContent)).toEqual(['Carrots', 'Leeks', '', 'Beans']);
			expect(formatter.format(editor)).toBe(markdown);
		});

		it('should only apply the transformers it is given', () => {
			// Arrange
			const formatter = setUp(new MarkdownFormatter([BOLD_STAR]));

			// Act
			parse(formatter, '# Plant **carrots**');

			// Assert
			expect(root.querySelector('h1')).toBeNull();
			expect(root.querySelector('.pr-u-fontWeightBold')?.textContent).toBe('carrots');
			expect(root.textContent).toBe('# Plant carrots');
		});
	});

	describe('tags', () => {
		it('should leave tags as text without the tags transformer', () => {
			// Arrange
			const formatter = setUp();

			// Act
			parse(formatter, 'Hello {{gardener}}');

			// Assert
			expect(root.querySelector('[data-lexical-decorator]')).toBeNull();
			expect(formatter.format(editor)).toBe('Hello {{gardener}}');
		});

		it('should turn tags into tag nodes and give them back with the tags transformer', () => {
			// Arrange
			const formatter = setUp(new MarkdownFormatter([...DEFAULT_MARKDOWN_TRANSFORMERS, TAGS]));

			// Act
			parse(formatter, '{{gardener}} waters the {{vegetable}}');

			// Assert
			expect([...root.querySelectorAll('[data-lexical-decorator]')].map((tag) => tag.textContent)).toEqual(['{{gardener}}', '{{vegetable}}']);
			expect(formatter.format(editor)).toBe('{{gardener}} waters the {{vegetable}}');
		});
	});

	describe('shortcuts', () => {
		it.each([
			['# ', 'h1'],
			['- ', 'ul'],
			['1. ', 'ol'],
		])('should turn a line starting with "%s" into a %s', (shortcut, rendered) => {
			// Arrange
			setUp();
			editor.update(
				() => {
					const paragraph = $createParagraphNode();
					$getRoot().clear().append(paragraph);
					paragraph.select();
				},
				{ discrete: true },
			);

			// Act
			type(shortcut.trimEnd());
			// Shortcuts run on the space typed right after the markdown syntax
			type(' ');
			type('Carrots');

			// Assert
			expect(root.querySelector(rendered)?.textContent).toBe('Carrots');
		});
	});
});
