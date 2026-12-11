### 22.2.0

#### Fixed

- Paragraphs, lists and headings of the editor and its read-only view keep their spacing in apps that don't load the global textFlow CSS.

### 22.1.3

#### Fixed

- The toolbar no longer shows up or moves while the field is removed with a leave animation.

### 22.1.2

#### Fixed

- Tag chips of the toolbar show a pointer cursor on hover.

### 22.1.1

#### Fixed

- Enabling the form control with the headings plugin no longer turns the block holding the selection into a paragraph.

### 22.0.1

#### Fixed

- Tags copy/paste and undo in plain-text mode.
- Editable area is now exposed as multiline (`aria-multiline`).

### 22.0.0

#### Added

- `secondary` and `group` properties on a tag: secondary tags are no longer displayed inline but offered in a searchable dropdown, grouped when a `group` is set.

#### Changed

- Link template context is now typed by `LinkTemplateContext` and exposes `isAutoLink` alongside `href`, `title` and `target`.

#### Fixed

- Delete button is no longer displayed in the link popover of an autolink.

### 21.4.1

#### Fixed

- Links are displayed as external ones in presentation mode.

### 21.3.1

#### Fixed

- `Shift` + `Enter` no longer inserts a soft line break inside lists.
- Pending value initialization is handled, so a value set before the editor is ready is no longer lost.

### 21.3.0

#### Fixed

- Already-encoded link URLs are no longer double-encoded.
- Markdown input is no longer sanitized, preserving the authored content.

### 21.2.3

#### Fixed

- Link popover is disabled in `presentation` mode.

### 21.2.1

#### Fixed

- The delete button is removed from the link popover for autolinks.

### 21.1.3

#### Fixed

- Trailing whitespace issues with markdown (Lexical update).
- `!` is now a valid character in URLs.
- Context issues when editing an existing link.

### 21.1.1

#### Fixed

- The editor is no longer marked as touched on initialization.
- Caret position when a tag is added in last position.
- Input typing of the markdown formatter.
- Race condition between the child nodes and the editor.

### 21.1.0

#### Added

- Formatter directives to declare the output format of the editor (`html`, `markdown`, `plain-text`).
- `presentation` display mode support.

#### Removed

- Underline text style from the toolbar.

### 21.0.1

#### Fixed

- The tag plugin and the plain-text formatter no longer depend on `@lexical/markdown`.

### 21.0.0

#### Added

- `hideToolbar` input.
- `focus()` method on the component.
- Markdown shortcuts while typing.
- Autolink plugin, turning typed URLs into links.

### 20.3.3

#### Fixed

- Better handling of an empty editor content.

### 20.3.2

#### Fixed

- Focus is no longer stolen when a tag description is updated.
- Markdown output preserves new lines.

### 20.3.0

#### Added

- Plain-text plugin support.

### 20.2.3

#### Added

- Clickable link popover in the link plugin.

#### Fixed

- The tag plugin imports the `chip` styles it relies on.

### 20.2.2

#### Fixed

- Tags could be displayed as raw keys.

### 20.2.1

#### Added

- Optional `tabindex` parameter.

### 20.2.0

#### Added

- Tag plugin, to insert dynamic tags in the content.

### 20.1.1

#### Fixed

- List buttons state when switching from one list mode to another.

### 19.3.4

#### Fixed

- `class` attributes are sanitized in the HTML output.
- Placeholder is displayed at initialization when there is no content.

### 19.3.1

#### Fixed

- The editor is no longer marked as touched and dirty when an initial value is set.
- Lexical dependency management.

### 19.3.0

#### Added

- `lu-rich-text-input` component with the `placeholder`, `autoResize` and `disableSpellcheck` inputs.
