import { $createParagraphNode, $getRoot, createEditor, DecoratorNode, EditorConfig, LexicalEditor } from 'lexical';
import { LexicalNodeView, LexicalNodeViews, renderLexicalNodeView } from './lexical-node-views';

class ViewNode extends DecoratorNode<null> {
	override $config() {
		return this.config('view', { extends: DecoratorNode });
	}

	override createDOM(_config: EditorConfig, editor: LexicalEditor): HTMLElement {
		return renderLexicalNodeView(this, editor) ?? document.createElement('i');
	}

	override updateDOM(): boolean {
		return false;
	}

	override isInline(): boolean {
		return true;
	}

	override decorate(): null {
		return null;
	}
}

describe(LexicalNodeViews.name, () => {
	let editor: LexicalEditor;
	let root: HTMLElement;
	let views: { destroy: ReturnType<typeof vi.fn> }[];
	let render: ReturnType<typeof vi.fn<() => LexicalNodeView | null>>;
	let unregister: () => void;

	function write(count: number): void {
		editor.update(
			() =>
				$getRoot()
					.clear()
					.append($createParagraphNode().append(...Array.from({ length: count }, () => new ViewNode()))),
			{ discrete: true },
		);
	}

	function renderedTags(): string[] {
		return Array.from(root.querySelectorAll('b, i')).map((element) => element.tagName);
	}

	beforeEach(() => {
		views = [];
		render = vi.fn(() => {
			const view = { destroy: vi.fn() };
			views.push(view);
			return { element: document.createElement('b'), view };
		});
		root = document.createElement('div');
		editor = createEditor({
			nodes: [ViewNode],
			onError: (error) => {
				throw error;
			},
		});
		editor.setRootElement(root);
		unregister = new LexicalNodeViews().register(editor, ViewNode, render);
	});

	it('should render the nodes through their plugin and destroy the views of removed ones', () => {
		write(2);

		expect(renderedTags()).toEqual(['B', 'B']);

		write(0);

		expect(views).toHaveLength(2);
		views.forEach((view) => expect(view.destroy).toHaveBeenCalledOnce());
	});

	it('should destroy the view of a recreated element and render a new one', () => {
		write(1);

		editor.setRootElement(null);
		editor.setRootElement(root);

		expect(renderedTags()).toEqual(['B']);
		expect(views[0].destroy).toHaveBeenCalledOnce();
		expect(views[1].destroy).not.toHaveBeenCalled();
	});

	it('should fall back to a plain element when the plugin renders nothing', () => {
		render.mockReturnValueOnce(null);
		write(1);

		expect(renderedTags()).toEqual(['I']);
		expect(() => write(0)).not.toThrow();
	});

	it('should render nothing once unregistered', () => {
		unregister();
		write(1);

		expect(renderedTags()).toEqual(['I']);
	});
});
