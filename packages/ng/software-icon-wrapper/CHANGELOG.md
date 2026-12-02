### 22.1.3

#### Fixed

- Items declared in a `@for` loop are counted correctly: one icon was missing and the `+N` counter was wrong.

#### Deprecated

- `*SoftwareIconWrapperItem` selector, use `*luSoftwareIconWrapperItem` instead.

### 21.2.3

#### Added

- `lu-software-icon-wrapper` component (`softwareIconWrapper`) to display a collection of software icons, with the `size`, `max` and `intl` inputs.
- `[SoftwareIconWrapperItem]` directive to declare each icon of the collection.
