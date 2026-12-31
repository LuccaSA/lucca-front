# Property names

Directory of the names shared across components. Before naming a new input, check whether the concept already has a name here and reuse it, along with its type and description. If a concept is missing, add it in the same PR as the component that introduces it.

## Angular inputs

- **Description**: wording for the input's JSDoc and its story `description`. Replace `<component>` with the component name.
- **Avoid**: names that should not be used for this concept, either because they are ambiguous, collide with a native attribute, or were used in the past and are being phased out. They remain valid for a different concept (`level` is wrong for a heading level, but right for `lu-priority-level`).
- Boolean inputs default to `false` and use the boolean transform; inputs with a closed set of values are typed with a union derived from an `as const` array (`BUTTON_SIZE` → `ButtonSize`). See [Developer eXperience](../contributing.md#dx).

### Appearance

| Input          | Type                            | Description                                                                                                                                                 | Avoid                          |
| -------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `size`         | union of `'XXS'` … `'XXXL'`     | Changes the size of the `<component>`.                                                                                                                      | `small`, `large` (booleans)    |
| `palette`      | `Palette` union or `string`     | Applies a color palette to the `<component>`.                                                                                                               | `color`, `theme`               |
| `state`        | union (`'success'`, `'error'`…) | `<component>` state.                                                                                                                                        | `status`, `type`               |
| `critical`     | `boolean`                       | Marks an action with significant or irreversible consequences.                                                                                              | `danger`, `destructive`        |
| `AI`           | `boolean`                       | Applies AI colors.                                                                                                                                          | `ai`, `isAI`                   |
| `inverted`     | `boolean`                       | Adjusts the colors of the `<component>` for use on a dark background.                                                                                       | `reverse`, `dark` (see below)  |
| `dark`         | `boolean`                       | Applies a dark style for use on a gray background.                                                                                                          | `inverted` (different meaning) |
| `vertical`     | `boolean`                       | Displays the `<component>` vertically.                                                                                                                      | `orientation`, `column`        |
| `horizontal`   | `boolean`                       | Displays the `<component>` horizontally, when it is vertical by default (the name follows the default layout: `vertical` when it is horizontal by default). | `orientation`, `row`           |
| `withEllipsis` | `boolean`                       | Truncates the text with an ellipsis and adds a tooltip when it is too long.                                                                                 | `ellipsis`, `truncate`         |
| `divider`      | `boolean`                       | Displays a divider in the `<component>`.                                                                                                                    | `separator`, `withDivider`     |
| `shape`        | union (`'square'`, `'circle'`…) | Changes the shape of the `<component>`.                                                                                                                     | `circle`, `rounded` (booleans) |

### Content

| Input          | Type                        | Description                                                                                                                   | Avoid                                          |
| -------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `label`        | `string` or `PortalContent` | Changes the text displayed by the `<component>`.                                                                              | `text`, `content`                              |
| `heading`      | `string` or `PortalContent` | Changes the title displayed by the `<component>`.                                                                             | `title` (native attribute)                     |
| `headingLevel` | number union (`1` … `6`)    | Aria level of the title, exposed as a heading. Defaults to `<n>`: set it when the title is not an `h<n>` in the page outline. | `hx`, `level`, `titleLevel`                    |
| `headingStyle` | number union (`1`, `2`…)    | Applies the visual style of an `h<n>` to the title, regardless of its `headingLevel`.                                         | `hxStyle`, `titleStyle`                        |
| `textStyle`    | union (`'bodyM'`, `'h2'`…)  | Applies the typography of a body size or a heading to the `<component>`, like the `pr-u-body*` and `pr-u-h*` utilities.       | `size` + `headingStyle` together, `typography` |
| `subheading`   | `string` or `PortalContent` | Changes the subtitle displayed below the title of the `<component>`.                                                          | `subtitle`, `description`                      |
| `description`  | `string` or `PortalContent` | Adds an explanatory text to the `<component>`, longer than a subtitle (use `subheading` for a subtitle below the title).      | `text`, `details`, `body`                      |
| `bubbleIcon`   | `LuccaIcon`                 | Displays a decorative bubble icon before the title of the `<component>`.                                                      | `icon` (inline icon)                           |
| `lines`        | `number`                    | Defines the number of lines displayed by the `<component>`.                                                                   | `count`                                        |
| `assignee`     | `string`                    | Name of the person in charge of the `<component>`.                                                                            | `owner`, `user`, `responsible`                 |
| `automatic`    | `boolean`                   | Marks the `<component>` as carried out by the system, in place of an `assignee`.                                              | `auto`, `isAutomatic`, `system`                |
| `date`         | `Date`                      | Date of the `<component>`, formatted according to the locale.                                                                 | `dateLabel`, `when`                            |
| `hiddenLabel`  | `boolean`                   | Hides the label while keeping it in the DOM for screen readers.                                                               | `showLabel`, `hideLabel`, `labelHidden`        |
| `icon`         | `LuccaIcon`                 | Adds an icon to the `<component>`.                                                                                            | `iconName`, `glyph`                            |
| `numericBadge` | `number`                    | Displays a numeric badge after the label of the `<component>`, typically a counter.                                           | `count`, `counter` (field length), `badge`     |
| `alt`          | `string`                    | Information conveyed by the screen reader.                                                                                    | `ariaLabel`, `altText`                         |
| `tooltip`      | `string` or `SafeHtml`      | Displays an icon (?) associated with a tooltip.                                                                               | `help`, `hint`                                 |
| `withTooltip`  | `boolean`                   | Displays the label in a tooltip on hover.                                                                                     | `tooltip` (holds the tooltip content)          |

### Behavior

| Input         | Type             | Description                                                 | Avoid                               |
| ------------- | ---------------- | ----------------------------------------------------------- | ----------------------------------- |
| `disabled`    | `boolean`        | Disables the `<component>`.                                 | `isDisabled`, `disable`             |
| `loading`     | `boolean`        | Applies the loading state.                                  | `isLoading`, `pending`              |
| `expanded`    | `model<boolean>` | Expands the `<component>` content.                          | `open`, `opened`, `collapsed`       |
| `collapsable` | `boolean`        | Lets the `<component>` content fold behind a toggle.        | `collapsible`, `foldable`           |
| `current`     | `number`         | Position (from 1) of the current step of the `<component>`. | `step`, `activeStep`, `currentStep` |

### Filter views

| Input            | Type                                                                     | Description                                                                                                                                                                                                         | Avoid                                                                   |
| ---------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `isViewEditable` | `(view: T) => boolean`, or a type guard `(view: T) => view is TEditable` | Which views can be renamed or deleted: the others are listed without an options menu, like predefined views. Defaults to every view. Pass a type guard to narrow the type emitted by `renameView` and `deleteView`. | `editable` (boolean, applies to every view), `canEdit`, `readonlyViews` |

### Form fields

| Input                | Type                           | Description                                                                                                                                                           | Avoid                          |
| -------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `placeholder`        | `string`                       | Changes the field placeholder.                                                                                                                                        |                                |
| `required`           | `boolean`                      | Marks the field as required.                                                                                                                                          | `mandatory`                    |
| `autocomplete`       | `AutoFill` / `string`          | Changes the field's autocomplete behavior.                                                                                                                            |                                |
| `width`              | `FormFieldWidth` (`10` … `60`) | Applies a fixed width to the field.                                                                                                                                   | `size` (reserved for size)     |
| `hasClearer`         | `boolean`                      | Displays a button to clear the field when it is filled.                                                                                                               | `clearable`, `withClearer`     |
| `counter`            | `number`                       | Indicates the maximum number of characters for the field. This information is provided for guidance only: the field length must also be limited via the form control. | `maxLength` (native attribute) |
| `inlineMessage`      | `PortalContent`                | Adds descriptive text (help, error, etc.) below the form field.                                                                                                       | `helper`, `message`            |
| `inlineMessageState` | `InlineMessageState`           | Changes the state of the inline message.                                                                                                                              | `messageState`                 |
| `mixed`              | `boolean`                      | Applies a mixed (indeterminate) selection state (-) to the checkbox.                                                                                                  | `indeterminate`                |
| `checkbox`           | `boolean`                      | Displays a checkbox in the `<component>`, even outside a multiple selection.                                                                                          | `selected`, `withCheckbox`     |
| `defaultValue`       | same type as the field value   | Value the field falls back to: in a filter pill, the field keeps a neutral look and has no clear button while it holds it, and clearing the field restores it.        | `initialValue`, `resetValue`   |
| `presentation`       | `boolean`                      | Turns the form field into non-editable text.                                                                                                                          | `readonly` (native attribute)  |

### Tables

| Input        | Type                               | Description                                   | Avoid               |
| ------------ | ---------------------------------- | --------------------------------------------- | ------------------- |
| `align`      | `'start'` \| `'center'` \| `'end'` | Horizontally aligns the content of the cells. | `textAlign`, `left` |
| `selectable` | `boolean`                          | Makes table rows selectable via checkboxes.   | `checkable`         |

### Loaders

| Input   | Type                     | Description                                                                                                  | Avoid                                |
| ------- | ------------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| `width` | CSS length or `'random'` | Applies a width to the skeleton lines: any CSS length, or `'random'` for a random width between 33% and 66%. | `size` (reserved for size), `length` |

### Known deviations

Existing inputs that do not follow this directory yet. Renaming them is a breaking change: deprecate the old name and add the new one.

- `small` instead of `size="S"`: `lu-sortable-list`, `lu-sortable-list-item`, `lu-segmented-control`, `lu-segmented-control-tabs`, `lu-comment-block`.
