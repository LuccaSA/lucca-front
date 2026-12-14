import { ChangeDetectionStrategy, Component, forwardRef, input, signal, viewChildren } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { HtmlFormatterDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/html';
import { PlainTextFormatterWithTagsDirective, provideLuRichTextPlainTextFormatter } from '@lucca-front/ng/forms/rich-text-input/formatters/plain-text';
import { $createParagraphNode, $createTextNode, $getRoot, LexicalEditor, ParagraphNode } from 'lexical';
import { vi } from 'vitest';
import { RICH_TEXT_PLUGIN_COMPONENT, RichTextInputComponent, RichTextPluginComponent } from './rich-text-input.component';

@Component({
	selector: 'lu-fake-plugin',
	template: '',
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [{ provide: RICH_TEXT_PLUGIN_COMPONENT, useExisting: forwardRef(() => FakePluginComponent) }],
})
class FakePluginComponent implements RichTextPluginComponent {
	readonly name = input.required<string>();
	readonly tabindex = signal(-1);
	readonly setEditorInstance = vi.fn();
	readonly setDisabledState = vi.fn();
	readonly focus = vi.fn();
}

// Mimics the toolbar plugin: groups nested plugins in its own view
@Component({
	selector: 'lu-fake-plugin-group',
	imports: [FakePluginComponent],
	template: `<lu-fake-plugin name="b" /><lu-fake-plugin name="c" />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [{ provide: RICH_TEXT_PLUGIN_COMPONENT, useExisting: forwardRef(() => FakePluginGroupComponent) }],
})
class FakePluginGroupComponent implements RichTextPluginComponent {
	readonly pluginComponents = viewChildren(RICH_TEXT_PLUGIN_COMPONENT);

	setEditorInstance(): void {
		return;
	}

	setDisabledState(isDisabled: boolean): void {
		this.pluginComponents().forEach((plugin) => plugin.setDisabledState(isDisabled));
	}
}

@Component({
	selector: 'lu-rich-text-input-host',
	imports: [ReactiveFormsModule, FormFieldComponent, RichTextInputComponent, PlainTextFormatterWithTagsDirective, FakePluginComponent, FakePluginGroupComponent],
	template: `
		<lu-form-field label="Description" [presentation]="presentation()">
			<lu-rich-text-input luWithPlainTextTagsFormatter placeholder="Write here" [formControl]="formControl">
				<lu-fake-plugin name="a" />
				<lu-fake-plugin-group />
				<lu-fake-plugin name="d" />
			</lu-rich-text-input>
		</lu-form-field>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class RichTextInputHostComponent {
	readonly presentation = signal(false);
	readonly formControl = new FormControl<string | null>('Hello world');
}

// The HTML formatter turns an empty editor into an empty paragraph, unlike the plain text one
@Component({
	selector: 'lu-rich-text-input-html-host',
	imports: [ReactiveFormsModule, RichTextInputComponent, HtmlFormatterDirective, FakePluginComponent],
	template: `
		<lu-rich-text-input luWithHtmlFormatter [formControl]="formControl">
			<lu-fake-plugin name="a" />
		</lu-rich-text-input>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class RichTextInputHtmlHostComponent {
	readonly formControl = new FormControl<string | null>(null);
}

/** Plugins receive the editor: editing through it is what typing does, without relying on how happy-dom handles contenteditable */
function editThroughPlugin(hostFixture: ComponentFixture<unknown>, update: () => void): void {
	const plugin = hostFixture.debugElement.query((el) => el.componentInstance instanceof FakePluginComponent).componentInstance as FakePluginComponent;
	const editor = plugin.setEditorInstance.mock.calls[0][0] as LexicalEditor;
	editor.update(update, { discrete: true });
}

describe(RichTextInputComponent.name, () => {
	let fixture: ComponentFixture<RichTextInputHostComponent>;
	let host: RichTextInputHostComponent;

	function getTextbox(): HTMLElement {
		return (fixture.nativeElement as HTMLElement).querySelector('[role="textbox"]')!;
	}

	function getToolbar(): HTMLElement {
		return (fixture.nativeElement as HTMLElement).querySelector('[role="toolbar"]')!;
	}

	function getPlugins(): Record<string, FakePluginComponent> {
		const plugins = fixture.debugElement.queryAll((el) => el.componentInstance instanceof FakePluginComponent).map((el) => el.componentInstance as FakePluginComponent);
		return Object.fromEntries(plugins.map((plugin) => [plugin.name(), plugin]));
	}

	function getTabindexes(): Record<string, number> {
		return Object.fromEntries(Object.entries(getPlugins()).map(([name, plugin]) => [name, plugin.tabindex()]));
	}

	function pressOnToolbar(key: 'ArrowLeft' | 'ArrowRight'): void {
		getToolbar().dispatchEvent(new KeyboardEvent('keydown', { key }));
		fixture.detectChanges();
	}

	beforeEach(() => {
		// Root formatter for components created without the host (its directive provides one too)
		TestBed.configureTestingModule({ imports: [RichTextInputHostComponent], providers: [provideLuRichTextPlainTextFormatter()] });
		fixture = TestBed.createComponent(RichTextInputHostComponent);
		host = fixture.componentInstance;
		fixture.detectChanges();
	});

	describe('value', () => {
		it('should render the initial control value', async () => {
			// Assert
			await vi.waitFor(() => expect(getTextbox().textContent).toBe('Hello world'));
		});

		it('should render a value written before the editor is initialized', async () => {
			// Arrange
			const standalone = TestBed.createComponent(RichTextInputComponent);

			// Act
			standalone.componentInstance.writeValue('Pending value');
			standalone.detectChanges();

			// Assert
			await vi.waitFor(() => expect((standalone.nativeElement as HTMLElement).querySelector('[role="textbox"]')?.textContent).toBe('Pending value'));
		});

		it('should keep the control pristine and untouched when the value is set programmatically', async () => {
			// Arrange
			await vi.waitFor(() => expect(getTextbox().textContent).toBe('Hello world'));

			// Act
			host.formControl.setValue('Updated');
			await vi.waitFor(() => expect(getTextbox().textContent).toBe('Updated'));

			// Assert
			expect(host.formControl.pristine).toBe(true);
			expect(host.formControl.touched).toBe(false);
			expect(host.formControl.value).toBe('Updated');
		});
	});

	describe('user input', () => {
		function edit(update: () => void): void {
			editThroughPlugin(fixture, update);
		}

		beforeEach(async () => {
			await vi.waitFor(() => expect(getTextbox().textContent).toBe('Hello world'));
		});

		it('should send the formatted value and mark the control dirty and touched when the user edits the content', () => {
			// Act
			edit(() => ($getRoot().getFirstChildOrThrow() as ParagraphNode).append($createTextNode(' again')));

			// Assert
			expect(host.formControl.value).toBe('Hello world again');
			expect(host.formControl.dirty).toBe(true);
			expect(host.formControl.touched).toBe(true);
		});

		it('should send an empty string, not an empty paragraph, once the user clears the content', () => {
			// Arrange
			const htmlFixture = TestBed.createComponent(RichTextInputHtmlHostComponent);
			htmlFixture.detectChanges();
			editThroughPlugin(htmlFixture, () =>
				$getRoot()
					.clear()
					.append($createParagraphNode().append($createTextNode('Carrots'))),
			);
			expect(htmlFixture.componentInstance.formControl.value).toContain('Carrots');

			// Act
			editThroughPlugin(htmlFixture, () => $getRoot().clear().append($createParagraphNode()));

			// Assert
			expect(htmlFixture.componentInstance.formControl.value).toBe('');
		});

		it('should keep the control pristine and untouched when only the selection moves', () => {
			// Act
			edit(() => $getRoot().selectEnd());

			// Assert
			expect(host.formControl.pristine).toBe(true);
			expect(host.formControl.touched).toBe(false);
		});

		it('should mark the control touched, but keep it pristine, when the textbox loses focus', () => {
			// Act
			getTextbox().dispatchEvent(new FocusEvent('blur'));

			// Assert
			expect(host.formControl.touched).toBe(true);
			expect(host.formControl.pristine).toBe(true);
		});
	});

	describe('placeholder', () => {
		it('should expose the placeholder only while the editor is empty', async () => {
			// Arrange
			const placeholder = () => (fixture.nativeElement as HTMLElement).querySelector('.richTextField-content-placeholder');
			await vi.waitFor(() => {
				fixture.detectChanges();
				expect(getTextbox().getAttribute('aria-placeholder')).toBeNull();
			});
			expect(placeholder()).toBeNull();

			// Act
			host.formControl.setValue(null);

			// Assert
			await vi.waitFor(() => {
				fixture.detectChanges();
				expect(getTextbox().getAttribute('aria-placeholder')).toBe('Write here');
			});
			expect(placeholder()?.textContent).toBe('Write here');
		});
	});

	describe('presentation mode', () => {
		it('should move the tools out of the toolbar in presentation mode and back when leaving it', () => {
			// Arrange
			const plugin = (fixture.nativeElement as HTMLElement).querySelector('lu-fake-plugin')!;

			// Act
			host.presentation.set(true);
			fixture.detectChanges();

			// Assert
			expect(plugin.closest('.presentation-definition')).not.toBeNull();

			// Act
			host.presentation.set(false);
			fixture.detectChanges();

			// Assert
			expect(getToolbar().contains(plugin)).toBe(true);
		});
	});

	describe('destroy', () => {
		it('should keep the tools in the toolbar once destroyed, as the host may stay rendered during a leave animation', () => {
			// Arrange
			const toolbar = getToolbar();
			const plugin = (fixture.nativeElement as HTMLElement).querySelector('lu-fake-plugin')!;
			expect(toolbar.contains(plugin)).toBe(true);

			// Act
			fixture.destroy();

			// Assert
			expect(toolbar.contains(plugin)).toBe(true);
		});
	});

	describe('disabled state', () => {
		it('should reflect the disabled state on the editor and its plugins', () => {
			// Act
			host.formControl.disable();
			fixture.detectChanges();

			// Assert
			expect(getTextbox().getAttribute('aria-disabled')).toBe('true');
			expect(getTextbox().getAttribute('contenteditable')).toBe('false');
			Object.values(getPlugins()).forEach((plugin) => expect(plugin.setDisabledState).toHaveBeenLastCalledWith(true));
		});
	});

	describe('accessibility', () => {
		it('should link the textbox and toolbar to the form field label', () => {
			// Arrange
			const formField = fixture.debugElement.query((el) => el.componentInstance instanceof FormFieldComponent).componentInstance as FormFieldComponent;
			const id = formField.id();

			// Assert
			expect(id).not.toBe('');
			expect(getTextbox().getAttribute('aria-labelledby')).toContain(`${id}-label`);
			expect(getToolbar().getAttribute('aria-labelledby')).toBe(`${id}-label`);
			expect(getToolbar().getAttribute('aria-controls')).toBe(id);
		});

		it('should announce the textbox as multiline', () => {
			// Assert
			expect(getTextbox().getAttribute('aria-multiline')).toBe('true');
		});

		it('should make only the first plugin focusable initially', () => {
			// Assert
			expect(getTabindexes()).toEqual({ a: 0, b: -1, c: -1, d: -1 });
		});

		it('should move the roving tabindex through nested plugins with arrow keys', () => {
			// Act
			pressOnToolbar('ArrowRight');

			// Assert
			expect(getTabindexes()).toEqual({ a: -1, b: 0, c: -1, d: -1 });
			expect(getPlugins()['b'].focus).toHaveBeenCalledOnce();

			// Act
			pressOnToolbar('ArrowLeft');

			// Assert
			expect(getTabindexes()).toEqual({ a: 0, b: -1, c: -1, d: -1 });
		});

		it('should wrap the roving tabindex at both ends of the toolbar', () => {
			// Act
			pressOnToolbar('ArrowLeft');

			// Assert
			expect(getTabindexes()).toEqual({ a: -1, b: -1, c: -1, d: 0 });

			// Act
			pressOnToolbar('ArrowRight');

			// Assert
			expect(getTabindexes()).toEqual({ a: 0, b: -1, c: -1, d: -1 });
		});
	});
});
