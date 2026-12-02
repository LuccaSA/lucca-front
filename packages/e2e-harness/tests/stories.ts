/**
 * The stories the harness tests run against.
 *
 * They live here rather than in the spec because the global setup loads every one of them before
 * the workers start: a dev Storybook compiles a story the first time it is asked for, and eight
 * workers racing that compilation all blow their timeout at once.
 */

/** A select inside a form field, starting on a value, with every option available. */
export const SIMPLE_SELECT_FIELD_STORY = 'documentation-forms-fields-simple-select-angular--basic';

/** A bare select, outside any form field, whose loading state is bound to a story arg. */
export const SIMPLE_SELECT_BARE_STORY = 'documentation-forms-simpleselect--basic';

/** A select whose last options refuse selection. */
export const SIMPLE_SELECT_DISABLED_OPTIONS_STORY = 'documentation-forms-simpleselect--with-disabled-options';

/** A multi select inside a form field, starting empty, clearable, with every option available. */
export const MULTI_SELECT_FIELD_STORY = 'documentation-forms-fields-multi-select-angular--basic';

/** A bare multi select, outside any form field, whose `maxValuesShown` is bound to a story arg. */
export const MULTI_SELECT_BARE_STORY = 'documentation-forms-multiselect--basic';

/** A multi select starting on two values, half of whose options refuse selection. */
export const MULTI_SELECT_DISABLED_OPTIONS_STORY = 'documentation-forms-multiselect--with-disabled-options';

/** A select whose panel offers to make an option out of the search, whatever the search is. */
export const SIMPLE_SELECT_ADD_OPTION_STORY = 'documentation-forms-simpleselect--add-option';
export const MULTI_SELECT_ADD_OPTION_STORY = 'documentation-forms-multiselect--add-option';

/** A multi select whose panel offers to take every option at once, starting on none of them. */
export const MULTI_SELECT_SELECT_ALL_STORY = 'documentation-forms-multiselect--select-all';

/** A multi select whose options are nested, the panel taking the `tree` role. */
export const TREE_MULTI_SELECT_STORY = 'documentation-forms-multiselect--tree';

/** The same tree, held by a simple select: one value, and no parent/children shortcut. */
export const TREE_SIMPLE_SELECT_STORY = 'documentation-forms-simpleselect--tree';

/** A date input inside a form field, in `fr-FR`, whose value and bounds are bound to story args. */
export const DATE_INPUT_STORY = 'documentation-forms-date2-dateinput--basic';

/** A date input starting empty, whose calendar opens on its years rather than its days. */
export const DATE_INPUT_FROM_YEAR_STORY = 'documentation-forms-date2-dateinput--start-from-year';

/** A date range input inside a form field, in `fr-FR`, starting on today with no end. */
export const DATE_RANGE_INPUT_STORY = 'documentation-forms-date2-daterangeinput--basic';

/** The same, offering three shortcuts next to its calendars. */
export const DATE_RANGE_INPUT_SHORTCUTS_STORY = 'documentation-forms-date2-daterangeinput--with-shortcuts';

/** A template dialog opened by `luDialogOpen`, whose whole `LuDialogConfig` is bound to story args. */
export const DIALOG_STORY = 'documentation-overlays-dialog-angular--basic';

/** The same kind of dialog, wrapping its header, content and footer in a form with a required field. */
export const DIALOG_WITH_FORM_STORY = 'documentation-overlays-dialog-angular--with-form';

/** A dialog laying out three tabs, each holding its own `lu-dialog-content`. */
export const DIALOG_WITH_TABS_STORY = 'documentation-overlays-dialog-angular--with-tabs';

/** Up to five drawers named `Dialog 1` to `Dialog 5`, each opened from a button inside the previous one. */
export const DIALOG_MULTIPLE_STORY = 'documentation-overlays-dialog-angular-multiple--basic';

/** The same stack, with the CDK popover top layer turned off. */
export const DIALOG_MULTIPLE_NO_POPOVER_STORY = 'documentation-overlays-dialog-angular-multiple--without-popover-top-layer';

/** A drawer whose footer opens a `Confirmation` drawer on top of it through `LuDialogService`. */
export const DIALOG_CONFIRMATION_STORY = 'documentation-overlays-dialog-angular-confirmation--basic';

/** A component dialog opened by `LuDialogService`, whose `canClose` and `canCloseWithBackdrop` are bound to story args. */
export const DIALOG_CAN_CLOSE_STORY = 'documentation-overlays-dialog-canclose--basic';

/** A text input inside a form field, in `fr-FR`, starting on `Example value`, required, with a helper text. */
export const TEXT_INPUT_STORY = 'documentation-forms-fields-textfield-angular--basic';

/** A password input, starting empty and clearable, offering to show its value. */
export const TEXT_INPUT_PASSWORD_STORY = 'documentation-forms-fields-textfield-angular--password-visiblity';

/** A text input starting on `42`, between a `$` prefix announced as `dollars` and a `€/j` suffix announced as `euros par jour`. */
export const TEXT_INPUT_ADDONS_STORY = 'documentation-forms-fields-textfield-angular--with-prefix-and-suffix';

/** A text input starting empty and required, whose value goes through an IBAN mask. */
export const TEXT_INPUT_MASK_STORY = 'documentation-forms-fields-textfield-angular--iban-format';

/** A text input starting empty, neither required nor given an inline message. */
export const TEXT_INPUT_NO_MESSAGE_STORY = 'documentation-forms-fields-textfield-angular--ai';

/** A textarea inside a form field, required, with a helper text, whose value is bound to a story arg. */
export const TEXTAREA_INPUT_STORY = 'documentation-forms-fields-textareafield-angular--basic';

/** A raw `luInput` textarea in a form field whose invalid state is bound to a story arg, given an error message. */
export const FORM_FIELD_STORY = 'documentation-forms-fields-form-field--template';

/**
 * A pill per kind of input, in `fr-FR`, all empty: a multi select labelled after the `label` arg,
 * a simple select, a checkbox, a date and a date range. `clearable` and `disabled` are story args.
 */
export const FILTER_PILLS_STORY = 'documentation-forms-filterspills-filterpills-angular--basic';

/** A simple select pill and a multi select pill, each starting on its default value. */
export const FILTER_PILLS_SELECT_DEFAULT_VALUE_STORY = 'documentation-forms-filterspills-select-angular--default-value';

/** A checkbox pill alone, starting unchecked. */
export const FILTER_PILLS_CHECKBOX_STORY = 'documentation-forms-filterspills-checkbox-angular--basic';

/** A date pill and a date range pill, in `fr-FR`, both empty and clearable. */
export const FILTER_PILLS_DATE_STORY = 'documentation-forms-filterspills-date-angular--basic';

/** The same two date pills, each starting on its default value. */
export const FILTER_PILLS_DATE_DEFAULT_VALUE_STORY = 'documentation-forms-filterspills-date-angular--default-value';

/**
 * A filter bar, in `fr-FR`, holding a checkbox pill and three other pills. `optionalFilter` adds an
 * optional pill and the add-filter pill, `groupedOptionalFilters` more optional pills in groups,
 * and `resultsCount` the count the bar announces.
 */
export const FILTER_BAR_STORY = 'documentation-forms-filterspills-filterbar-angular-basic--basic';

/**
 * A data table whose columns, rows, foot, sort, selection, group and empty state are bound to story
 * args. Every cell reads `header` or `cell`, so it covers the structure, not the lookups by text.
 */
export const DATA_TABLE_STORY = 'documentation-listings-data-table-angular-basic--basic';

/**
 * A reorderable data table, `Header`/`Cell` columns and three rows reading `Header N`/`cell N`: the
 * only one with distinct texts, and a drag column in front of the data. Its `selectable` arg adds a
 * selection column with no select-all checkbox.
 */
export const DATA_TABLE_REORDER_STORY = 'documentation-listings-data-table-angular-draggable--basic';

/** A data table one of whose rows is rendered through a wrapper component laid out with `display: contents`. */
export const DATA_TABLE_INJECT_STORY = 'documentation-listings-data-table-angular-inject--basic';

/**
 * The documentation story: its buttons raise toasts of a fixed type and duration, with a title and
 * a message drawn at random, in a `position: fixed` stack at the top of the page.
 */
export const TOASTS_STORY = 'documentation-overlays-toasts--basic';

/**
 * The QA story: eight toasts added on load, none of which ever expires — the only deterministic
 * stack, which every read is tested against. Its stack is taken out of `position: fixed`.
 */
export const TOASTS_QA_STORY = 'qa-toast--basic';

/** Every story above, compiled once by the global setup. */
export const ALL_STORIES = [
	SIMPLE_SELECT_FIELD_STORY,
	SIMPLE_SELECT_BARE_STORY,
	SIMPLE_SELECT_DISABLED_OPTIONS_STORY,
	MULTI_SELECT_FIELD_STORY,
	MULTI_SELECT_BARE_STORY,
	MULTI_SELECT_DISABLED_OPTIONS_STORY,
	SIMPLE_SELECT_ADD_OPTION_STORY,
	MULTI_SELECT_ADD_OPTION_STORY,
	MULTI_SELECT_SELECT_ALL_STORY,
	TREE_MULTI_SELECT_STORY,
	TREE_SIMPLE_SELECT_STORY,
	DATE_INPUT_STORY,
	DATE_INPUT_FROM_YEAR_STORY,
	DATE_RANGE_INPUT_STORY,
	DATE_RANGE_INPUT_SHORTCUTS_STORY,
	DIALOG_STORY,
	DIALOG_WITH_FORM_STORY,
	DIALOG_WITH_TABS_STORY,
	DIALOG_MULTIPLE_STORY,
	DIALOG_MULTIPLE_NO_POPOVER_STORY,
	DIALOG_CONFIRMATION_STORY,
	DIALOG_CAN_CLOSE_STORY,
	TEXT_INPUT_STORY,
	TEXT_INPUT_PASSWORD_STORY,
	TEXT_INPUT_ADDONS_STORY,
	TEXT_INPUT_MASK_STORY,
	TEXT_INPUT_NO_MESSAGE_STORY,
	TEXTAREA_INPUT_STORY,
	FORM_FIELD_STORY,
	FILTER_PILLS_STORY,
	FILTER_PILLS_SELECT_DEFAULT_VALUE_STORY,
	FILTER_PILLS_CHECKBOX_STORY,
	FILTER_PILLS_DATE_STORY,
	FILTER_PILLS_DATE_DEFAULT_VALUE_STORY,
	FILTER_BAR_STORY,
	DATA_TABLE_STORY,
	DATA_TABLE_REORDER_STORY,
	DATA_TABLE_INJECT_STORY,
	TOASTS_STORY,
	TOASTS_QA_STORY,
];
