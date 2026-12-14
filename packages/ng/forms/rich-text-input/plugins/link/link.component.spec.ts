import { ChangeDetectionStrategy, Component, signal, ViewContainerRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { HtmlFormatterDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/html';
import { MarkdownFormatterDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/markdown';
import { $isLinkNode, LinkNode } from '@lexical/link';
import { $createTextNode, $getRoot, LexicalEditor } from 'lexical';
import { vi } from 'vitest';
import { RichTextInputComponent } from '../../rich-text-input.component';
import { RichTextInputToolbarComponent } from '../toolbar';
import { LinkComponent } from './link.component';

@Component({
	selector: 'lu-link-host',
	imports: [ReactiveFormsModule, FormFieldComponent, RichTextInputComponent, MarkdownFormatterDirective, RichTextInputToolbarComponent],
	// The Markdown formatter needs the nodes of the whole toolbar (lists, headings), as in the documented usage
	template: `
		<lu-form-field label="Notes" [presentation]="presentation()">
			<lu-rich-text-input luWithMarkdownFormatter [formControl]="formControl">
				<lu-rich-text-input-toolbar />
			</lu-rich-text-input>
		</lu-form-field>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class LinkHostComponent {
	readonly presentation = signal(false);
	readonly formControl = new FormControl<string | null>('Buy [seeds](https://example.org/seeds)');
}

// The HTML formatter leaves the selection at the end of the value it writes, here inside a link
@Component({
	selector: 'lu-link-html-host',
	imports: [ReactiveFormsModule, FormFieldComponent, RichTextInputComponent, HtmlFormatterDirective, RichTextInputToolbarComponent],
	template: `
		<lu-form-field label="Notes">
			<lu-rich-text-input luWithHtmlFormatter [formControl]="formControl">
				<lu-rich-text-input-toolbar />
			</lu-rich-text-input>
		</lu-form-field>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class LinkHtmlHostComponent {
	readonly formControl = new FormControl<string | null>(null);
}

describe(LinkComponent.name, () => {
	let fixture: ComponentFixture<LinkHostComponent>;
	let host: LinkHostComponent;

	function getLink(): HTMLAnchorElement | null {
		return (fixture.nativeElement as HTMLElement).querySelector('a[href="https://example.org/seeds"]');
	}

	beforeEach(async () => {
		TestBed.configureTestingModule({ imports: [LinkHostComponent], providers: [provideRouter([])] });
		fixture = TestBed.createComponent(LinkHostComponent);
		host = fixture.componentInstance;
		fixture.detectChanges();
		await vi.waitFor(() => expect(getLink()?.textContent).toContain('seeds'));
	});

	describe('presentation mode', () => {
		it('should not open links in a new tab while the field is edited, as the external icon would block the caret', () => {
			// Assert
			expect(getLink()?.getAttribute('target')).toBeNull();
			expect(getLink()?.querySelector('.icon-arrowExternal')).toBeNull();
		});

		it('should open links in a new tab in presentation mode', async () => {
			// Act
			host.presentation.set(true);
			fixture.detectChanges();

			// Assert
			await vi.waitFor(() => {
				fixture.detectChanges();
				expect(getLink()?.getAttribute('target')).toBe('_blank');
			});
			expect(getLink()?.querySelector('.icon-arrowExternal')).not.toBeNull();
			expect(getLink()?.textContent).toContain('seeds');
		});
	});

	it('should not press the link button when a value ending with a link is written', async () => {
		// Arrange
		const htmlFixture = TestBed.createComponent(LinkHtmlHostComponent);
		const element = htmlFixture.nativeElement as HTMLElement;

		htmlFixture.detectChanges();

		// Act
		htmlFixture.componentInstance.formControl.setValue('Buy <a href="https://example.org/seeds">seeds</a>');
		await vi.waitFor(() => expect(element.querySelector('a[href="https://example.org/seeds"]')).not.toBeNull());
		htmlFixture.detectChanges();

		// Assert
		expect(element.querySelector('lu-rich-text-plugin-link button')?.getAttribute('aria-pressed')).toBe('false');
	});

	it('should release the link button when the link is deleted from its popover', async () => {
		// Arrange
		const element = fixture.nativeElement as HTMLElement;
		const editor = element.querySelector<HTMLElement & { __lexicalEditor: LexicalEditor }>('[contenteditable]')!.__lexicalEditor;
		const linkButton = element.querySelector('lu-rich-text-plugin-link button')!;
		editor.update(() => $getRoot().selectEnd(), { discrete: true });
		fixture.detectChanges();
		expect(linkButton.getAttribute('aria-pressed')).toBe('true');

		// Act
		fixture.debugElement.query(By.directive(LinkComponent)).componentInstance.deleteLink();
		await vi.waitFor(() => expect(getLink()).toBeNull());
		fixture.detectChanges();

		// Assert
		expect(linkButton.getAttribute('aria-pressed')).toBe('false');
	});

	describe('link views', () => {
		function getEditor(): LexicalEditor {
			return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement & { __lexicalEditor: LexicalEditor }>('[contenteditable]')!.__lexicalEditor;
		}

		function getLinkViewCount(): number {
			return fixture.debugElement.query(By.directive(LinkComponent)).injector.get(ViewContainerRef).length;
		}

		it('should destroy the view of a link cleared from the editor', () => {
			// Act
			getEditor().update(() => $getRoot().clear(), { discrete: true });

			// Assert
			expect(getLink()).toBeNull();
			expect(getLinkViewCount()).toBe(0);
		});

		it('should destroy the view of a link removed after being cloned', () => {
			// Arrange
			const editor = getEditor();
			editor.update(() => $getLinkNode().append($createTextNode(' and bulbs')), { discrete: true });

			// Act
			editor.update(() => $getLinkNode().remove(), { discrete: true });

			// Assert
			expect(getLink()).toBeNull();
			expect(getLinkViewCount()).toBe(0);
		});

		it('should render the new URL when the URL of a link changes', () => {
			// Act
			getEditor().update(() => $getLinkNode().setURL('https://example.org/bulbs'), { discrete: true });

			// Assert
			const link = (fixture.nativeElement as HTMLElement).querySelector('[contenteditable] a');
			expect(link?.getAttribute('href')).toBe('https://example.org/bulbs');
			expect(link?.textContent).toContain('seeds');
			expect(getLinkViewCount()).toBe(1);
		});

		it('should keep a single view per link while the link is edited', () => {
			// Act
			getEditor().update(() => $getLinkNode().append($createTextNode(' and bulbs')), { discrete: true });

			// Assert
			expect(getLink()?.textContent).toContain('seeds and bulbs');
			expect(getLinkViewCount()).toBe(1);
		});
	});
});

function $getLinkNode(): LinkNode {
	return $getRoot()
		.getAllTextNodes()
		.map((node) => node.getParent())
		.find($isLinkNode)!;
}
