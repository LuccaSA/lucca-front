import { ChangeDetectionStrategy, Component, computed, Directive, effect, ElementRef, forwardRef, inject, input, output, signal, viewChild } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LuccaIcon } from '@lucca-front/icons';
import { luBooleanAttribute, luNullableNumberAttribute, luNumberAttribute } from '@lucca-front/ng/core';
import { FILTER_PILL_HOST_COMPONENT } from '@lucca-front/ng/filter-pills/core';
import { FormFieldWidth } from '@lucca-front/ng/form-field';
import { CheckboxInputComponent, ColorInputComponent, ColorOption, TextareaInputComponent, TextInputAddon, TextInputComponent } from '@lucca-front/ng/forms';
import { RichTextInputComponent, RichTextInputToolbarComponent, RichTextPluginTagComponent, Tag } from '@lucca-front/ng/forms/rich-text-input';
import { HtmlFormatterDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/html';
import { MarkdownFormatterDirective, MarkdownFormatterWithTagsDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/markdown';
import { PlainTextFormatterWithTagsDirective } from '@lucca-front/ng/forms/rich-text-input/formatters/plain-text';
import { ELEMENT_PAGE_CONTENT } from './element-component';

/*
 * Some form components only work with `ngModel` on their own host, or with an attribute directive: these wrappers are
 * registered under the component's tag and render the real component with them. The real component, rendered by Angular,
 * is not turned into a custom element again (see `define-element.ts`).
 *
 * They are value accessors themselves, so that the custom element handles them as any form component: `value`,
 * `valueChange`, `required` and the form field states.
 */
@Directive({
	host: {
		style: 'display: contents',
		'(focusout)': 'onTouched()',
	},
})
abstract class NgModelWrapper<T> implements ControlValueAccessor {
	protected readonly value = signal<T | null>(null);

	#onChange: (value: T | null) => void = () => {};
	protected onTouched: () => void = () => {};

	protected modelChange(value: T | null): void {
		this.value.set(value);
		this.#onChange(value);
	}

	writeValue(value: T | null): void {
		this.value.set(value);
	}

	registerOnChange(onChange: (value: T | null) => void): void {
		this.#onChange = onChange;
	}

	registerOnTouched(onTouched: () => void): void {
		this.onTouched = onTouched;
	}
}

@Component({
	selector: 'lu-web-components-color-input',
	imports: [ColorInputComponent, FormsModule],
	template: `<lu-color-input [colors]="colors()" [clearable]="clearable()" [compact]="compact()" [ngModel]="value()" (ngModelChange)="modelChange($event)" />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ColorInputElementComponent), multi: true }],
})
export class ColorInputElementComponent extends NgModelWrapper<ColorOption> {
	/**
	 * Colors to choose from
	 */
	readonly colors = input.required<ColorOption[]>();

	/**
	 * Allows to clear the value
	 */
	readonly clearable = input(false, { transform: luBooleanAttribute });

	/**
	 * Compact display
	 */
	readonly compact = input(false, { transform: luBooleanAttribute });
}

type RichTextFormatter = 'html' | 'htmlTags' | 'markdown' | 'markdownTags' | 'plainTextTags';

// Attributes of the formatter directives, as written on `lu-rich-text-input`
const FORMATTER_ATTRIBUTES: [string, RichTextFormatter][] = [
	['luWithMarkdownFormatter', 'markdown'],
	['luWithMarkdownTagsFormatter', 'markdownTags'],
	['luWithPlainTextTagsFormatter', 'plainTextTags'],
	['luWithHtmlFormatter', 'html'],
];

@Component({
	selector: 'lu-web-components-rich-text-input',
	imports: [
		RichTextInputComponent,
		RichTextInputToolbarComponent,
		FormsModule,
		HtmlFormatterDirective,
		MarkdownFormatterDirective,
		MarkdownFormatterWithTagsDirective,
		PlainTextFormatterWithTagsDirective,
		RichTextPluginTagComponent,
	],
	template: `
		@switch (formatter) {
			@case ('markdown') {
				<lu-rich-text-input
					luWithMarkdownFormatter
					[placeholder]="placeholder()"
					[disableSpellcheck]="disableSpellcheck()"
					[autoResize]="autoResize()"
					[hideToolbar]="toolbarHidden()"
					[ngModel]="value()"
					(ngModelChange)="modelChange($event)"
				>
					<lu-rich-text-input-toolbar [class.pr-u-displayNone]="!toolbar" />
				</lu-rich-text-input>
			}
			@case ('markdownTags') {
				<lu-rich-text-input
					luWithMarkdownTagsFormatter
					[placeholder]="placeholder()"
					[disableSpellcheck]="disableSpellcheck()"
					[autoResize]="autoResize()"
					[hideToolbar]="toolbarHidden()"
					[ngModel]="value()"
					(ngModelChange)="modelChange($event)"
				>
					<lu-rich-text-input-toolbar [class.pr-u-displayNone]="!toolbar" />
					<lu-rich-text-plugin-tag [tags]="tags()" />
				</lu-rich-text-input>
			}
			@case ('plainTextTags') {
				<lu-rich-text-input
					luWithPlainTextTagsFormatter
					[placeholder]="placeholder()"
					[disableSpellcheck]="disableSpellcheck()"
					[autoResize]="autoResize()"
					[hideToolbar]="toolbarHidden()"
					[ngModel]="value()"
					(ngModelChange)="modelChange($event)"
				>
					<lu-rich-text-input-toolbar [class.pr-u-displayNone]="!toolbar" />
					<lu-rich-text-plugin-tag [tags]="tags()" />
				</lu-rich-text-input>
			}
			@case ('htmlTags') {
				<lu-rich-text-input
					luWithHtmlFormatter
					[placeholder]="placeholder()"
					[disableSpellcheck]="disableSpellcheck()"
					[autoResize]="autoResize()"
					[hideToolbar]="toolbarHidden()"
					[ngModel]="value()"
					(ngModelChange)="modelChange($event)"
				>
					<lu-rich-text-input-toolbar [class.pr-u-displayNone]="!toolbar" />
					<lu-rich-text-plugin-tag [tags]="tags()" />
				</lu-rich-text-input>
			}
			@default {
				<lu-rich-text-input
					luWithHtmlFormatter
					[placeholder]="placeholder()"
					[disableSpellcheck]="disableSpellcheck()"
					[autoResize]="autoResize()"
					[hideToolbar]="toolbarHidden()"
					[ngModel]="value()"
					(ngModelChange)="modelChange($event)"
				>
					<lu-rich-text-input-toolbar [class.pr-u-displayNone]="!toolbar" />
				</lu-rich-text-input>
			}
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => RichTextInputElementComponent), multi: true }],
})
export class RichTextInputElementComponent extends NgModelWrapper<string> {
	readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

	/**
	 * Whether the page put a `lu-rich-text-input-toolbar` in it, as in the Angular template. The formatting toolbar is
	 * always rendered, hidden otherwise: the editor, created on init, needs the nodes of its plugins.
	 */
	protected readonly toolbar = inject(ELEMENT_PAGE_CONTENT).some((node) => node.nodeName === 'LU-RICH-TEXT-INPUT-TOOLBAR');

	/**
	 * The `lu-rich-text-plugin-tag` element the page put in it, whose `tags` the page sets as a property, or as a JSON
	 * attribute.
	 */
	protected readonly tagPlugin = inject(ELEMENT_PAGE_CONTENT).find((node): node is HTMLElement => node instanceof HTMLElement && node.localName === 'lu-rich-text-plugin-tag');

	protected readonly tags = signal<Tag[]>(this.tagPlugin ? readTags(this.tagPlugin) : []);

	// The toolbar holds the plugins: shown for the formatting toolbar or the tag plugin of the page
	protected readonly toolbarHidden = computed(() => this.hideToolbar() || !(this.toolbar || this.tagPlugin));

	/**
	 * Static, as the attribute directive it stands for. Each formatter is a case of the template rather than an `@if`
	 * around the tag plugin: the editor, created on init, needs the nodes of its plugins. The tags formatters always
	 * render it, as they need its node.
	 */
	protected readonly formatter: RichTextFormatter = withTagPlugin(FORMATTER_ATTRIBUTES.find(([attribute]) => this.#host.hasAttribute(attribute))?.[1] ?? 'html', this.tagPlugin !== undefined);

	constructor() {
		super();
		const plugin = this.tagPlugin;
		if (plugin) {
			Object.defineProperty(plugin, 'tags', { get: () => this.tags(), set: (tags: Tag[]) => this.tags.set(tags ?? []), configurable: true });
		}
	}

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

// The HTML formatter takes the tag plugin when the page gives one
const withTagPlugin = (formatter: RichTextFormatter, tagPlugin: boolean): RichTextFormatter => (formatter === 'html' && tagPlugin ? 'htmlTags' : formatter);

// The tags of a page `lu-rich-text-plugin-tag`: the property set by the page, or else its JSON attribute
function readTags(plugin: HTMLElement): Tag[] {
	const property = (plugin as HTMLElement & { tags?: Tag[] }).tags;
	if (property !== undefined) {
		return property ?? [];
	}
	try {
		return JSON.parse(plugin.getAttribute('tags') ?? '[]') as Tag[];
	} catch {
		console.warn('lu-rich-text-plugin-tag: tags is not valid JSON', plugin);
		return [];
	}
}

@Component({
	selector: 'lu-web-components-text-input',
	imports: [TextInputComponent, FormsModule],
	template: `
		<lu-text-input
			[mask]="mask()"
			[placeholder]="placeholder()"
			[autocomplete]="autocomplete()"
			[hasClearer]="hasClearer()"
			[hasSearchIcon]="hasSearchIcon()"
			[searchIcon]="searchIcon()"
			[valueAlignRight]="valueAlignRight()"
			[prefix]="prefix()"
			[suffix]="suffix()"
			[minlength]="minlength()"
			[maxlength]="maxlength()"
			[type]="type()"
			[width]="width()"
			[ngModel]="value()"
			(ngModelChange)="modelChange($event)"
			(blur)="blur.emit($event)"
		/>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TextInputElementComponent), multi: true }],
})
export class TextInputElementComponent extends NgModelWrapper<string> {
	/**
	 * Input mask, as in ngx-mask
	 */
	readonly mask = input<string | null>(null);

	/**
	 * Placeholder of the input
	 */
	readonly placeholder = input('');

	/**
	 * Autocomplete attribute of the input
	 */
	readonly autocomplete = input<AutoFill>('off');

	/**
	 * Displays a button clearing the value
	 */
	readonly hasClearer = input(false, { transform: luBooleanAttribute });

	/**
	 * Displays a search icon
	 */
	readonly hasSearchIcon = input(false, { transform: luBooleanAttribute });

	/**
	 * Search icon displayed with `hasSearchIcon`
	 */
	readonly searchIcon = input<LuccaIcon>('searchMagnifyingGlass');

	/**
	 * Aligns the value on the right
	 */
	readonly valueAlignRight = input(false, { transform: luBooleanAttribute });

	/**
	 * Text or icon before the value
	 */
	readonly prefix = input<TextInputAddon>();

	/**
	 * Text or icon after the value
	 */
	readonly suffix = input<TextInputAddon>();

	/**
	 * Minimum length of the value
	 */
	readonly minlength = input(0, { transform: luNumberAttribute });

	/**
	 * Maximum length of the value
	 */
	readonly maxlength = input(0, { transform: luNumberAttribute });

	/**
	 * Type of the input
	 */
	readonly type = input<'text' | 'email' | 'password' | 'url'>('text');

	/**
	 * Width of the input itself, using the same scale as the form field width
	 */
	readonly width = input(null, { transform: luNullableNumberAttribute<FormFieldWidth> });

	/**
	 * Emits when the input loses focus
	 */
	// eslint-disable-next-line @angular-eslint/no-output-native
	readonly blur = output<FocusEvent>();
}

@Component({
	selector: 'lu-web-components-textarea-input',
	imports: [TextareaInputComponent, FormsModule],
	template: `
		<lu-textarea-input
			[placeholder]="placeholder()"
			[rows]="rows()"
			[autoResize]="autoResize()"
			[autoResizeScrollIntoView]="autoResizeScrollIntoView()"
			[disableSpellcheck]="disableSpellcheck()"
			[ngModel]="value()"
			(ngModelChange)="modelChange($event)"
		/>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TextareaInputElementComponent), multi: true }],
})
export class TextareaInputElementComponent extends NgModelWrapper<string> {
	/**
	 * Placeholder of the textarea
	 */
	readonly placeholder = input('');

	/**
	 * Number of rows displayed
	 */
	readonly rows = input(3, { transform: luNumberAttribute });

	/**
	 * Grows with its content
	 */
	readonly autoResize = input(false, { transform: luBooleanAttribute });

	/**
	 * Keeps the bottom of the textarea in view while it grows
	 */
	readonly autoResizeScrollIntoView = input(false, { transform: luBooleanAttribute });

	/**
	 * Disables the browser spellcheck
	 */
	readonly disableSpellcheck = input(false, { transform: luBooleanAttribute });
}

/**
 * In a filter pill, the checkbox is registered with the pill rather than found by its content query, which does not see
 * the page elements.
 */
@Component({
	selector: 'lu-web-components-checkbox-input',
	imports: [CheckboxInputComponent, FormsModule],
	template: `<lu-checkbox-input [checklist]="checklist()" [mixed]="mixed()" [ngModel]="value()" (ngModelChange)="modelChange($event)" />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CheckboxInputElementComponent), multi: true }],
})
export class CheckboxInputElementComponent extends NgModelWrapper<boolean> {
	private readonly checkbox = viewChild.required(CheckboxInputComponent);

	/**
	 * Displays the checkbox as an item of a checklist
	 */
	readonly checklist = input(false, { transform: luBooleanAttribute });

	/**
	 * Sets `aria-checked="mixed"`
	 */
	readonly mixed = input(false, { transform: luBooleanAttribute });

	constructor() {
		super();
		const pill = inject(FILTER_PILL_HOST_COMPONENT, { optional: true });
		if (pill) {
			effect(() => pill.registerInput(this.checkbox()));
		}
	}
}
