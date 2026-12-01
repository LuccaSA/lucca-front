import { ChangeDetectionStrategy, Component, ElementRef, inject, input, model, output } from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { luBooleanAttribute } from '@lucca-front/ng/core';
import { RichTextInputComponent, RichTextInputToolbarComponent } from '@lucca-front/ng/forms/rich-text-input';
import { HtmlFormatterDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/html';
import { MarkdownFormatterDirective, MarkdownFormatterWithTagsDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/markdown';
import { PlainTextFormatterWithTagsDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/plain-text';
import { ELEMENT_PAGE_CONTENT } from './element-component';

type RichTextFormatter = 'html' | 'markdown' | 'markdownTags' | 'plainTextTags';

// Attributes of the formatter directives, as written on `lu-rich-text-input`
const FORMATTER_ATTRIBUTES: [string, RichTextFormatter][] = [
	['luWithMarkdownFormatter', 'markdown'],
	['luWithMarkdownTagsFormatter', 'markdownTags'],
	['luWithPlainTextTagsFormatter', 'plainTextTags'],
	['luWithHtmlFormatter', 'html'],
];

/*
 * `lu-rich-text-input` needs a formatter directive on its own host: this wrapper is registered under its tag and renders
 * the real component with the formatter attribute the page wrote. The real component, rendered by Angular, is not turned
 * into a custom element again (see `define-element.ts`).
 *
 * It is a form component itself, so that the custom element handles it as any other: `value`, `valueChange`, `required`
 * and the form field states.
 */
@Component({
	selector: 'lu-web-components-rich-text-input',
	imports: [RichTextInputComponent, RichTextInputToolbarComponent, HtmlFormatterDirective, MarkdownFormatterDirective, MarkdownFormatterWithTagsDirective, PlainTextFormatterWithTagsDirective],
	host: {
		style: 'display: contents',
	},
	template: `
		@switch (formatter) {
			@case ('markdown') {
				<lu-rich-text-input
					luWithMarkdownFormatter
					[placeholder]="placeholder()"
					[disableSpellcheck]="disableSpellcheck()"
					[autoResize]="autoResize()"
					[hideToolbar]="hideToolbar() || !toolbar"
					[disabled]="disabled()"
					[(value)]="value"
					(touch)="touch.emit()"
				>
					<lu-rich-text-input-toolbar />
				</lu-rich-text-input>
			}
			@case ('markdownTags') {
				<lu-rich-text-input
					luWithMarkdownTagsFormatter
					[placeholder]="placeholder()"
					[disableSpellcheck]="disableSpellcheck()"
					[autoResize]="autoResize()"
					[hideToolbar]="hideToolbar() || !toolbar"
					[disabled]="disabled()"
					[(value)]="value"
					(touch)="touch.emit()"
				>
					<lu-rich-text-input-toolbar />
				</lu-rich-text-input>
			}
			@case ('plainTextTags') {
				<lu-rich-text-input
					luWithPlainTextTagsFormatter
					[placeholder]="placeholder()"
					[disableSpellcheck]="disableSpellcheck()"
					[autoResize]="autoResize()"
					[hideToolbar]="hideToolbar() || !toolbar"
					[disabled]="disabled()"
					[(value)]="value"
					(touch)="touch.emit()"
				>
					<lu-rich-text-input-toolbar />
				</lu-rich-text-input>
			}
			@default {
				<lu-rich-text-input
					luWithHtmlFormatter
					[placeholder]="placeholder()"
					[disableSpellcheck]="disableSpellcheck()"
					[autoResize]="autoResize()"
					[hideToolbar]="hideToolbar() || !toolbar"
					[disabled]="disabled()"
					[(value)]="value"
					(touch)="touch.emit()"
				>
					<lu-rich-text-input-toolbar />
				</lu-rich-text-input>
			}
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RichTextInputElementComponent implements FormValueControl<string | null> {
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	// Static, as the attribute directive it stands for
	protected readonly formatter: RichTextFormatter = FORMATTER_ATTRIBUTES.find(([attribute]) => this.#host.hasAttribute(attribute))?.[1] ?? 'html';

	/**
	 * Whether the page put a `lu-rich-text-input-toolbar` in it, as in the Angular template. The toolbar is always
	 * rendered, hidden otherwise: the editor, created on init, needs the nodes of its plugins.
	 */
	protected readonly toolbar = inject(ELEMENT_PAGE_CONTENT).some((node) => node.nodeName === 'LU-RICH-TEXT-INPUT-TOOLBAR');

	/**
	 * Value of the editor, in the format of its formatter
	 */
	readonly value = model<string | null>(null);

	/**
	 * Emitted when the editor loses the focus
	 */
	readonly touch = output<void>();

	/**
	 * Disables the editor
	 */
	readonly disabled = input(false, { transform: luBooleanAttribute });

	/**
	 * Placeholder of the editor
	 */
	readonly placeholder = input('');

	/**
	 * Disables the browser spellcheck
	 */
	readonly disableSpellcheck = input(false, { transform: luBooleanAttribute });

	/**
	 * Grows with its content
	 */
	readonly autoResize = input(false, { transform: luBooleanAttribute });

	/**
	 * Hides the toolbar
	 */
	readonly hideToolbar = input(false, { transform: luBooleanAttribute });
}
