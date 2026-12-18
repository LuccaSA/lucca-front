# chips-input

## 2026-12-18 — The keyboard moves the focus to the chips

Status: accepted · PR #5767

**Context** — From the text input, keyboard users must reach the chips to remove them. Either the focus stays in the input and a chip is selected visually, or the focus itself moves to the chips.

**Decision** — The focus moves to the delete buttons of the chips, as in the recipients field of Gmail:

- with the caret at the start of the input, Backspace and Left move the focus to the last chip that can be removed;
- Left and Right move between chips, and Right after the last chip goes back to the input;
- Backspace and Delete remove the focused chip and move the focus to its neighbor;
- chips that cannot be removed are skipped.

**Consequences** — Screen readers announce the focused button with the value it removes: no live announcement has to describe a selection. The text being typed stays in the input while the focus visits the chips. The tooltip of a truncated chip only shows when its content is reached with Tab.

**Rejected options** — A visual selection and another pair of keys:

- a first Backspace selects the last chip and a second one removes it: the focus stays in the input, and nothing tells sighted keyboard users that they are in between;
- Up and Down as well as Left and Right: in the input, they already move the caret on macOS, and a future list of suggestions would need them.

## 2026-12-18 — Delimiters depend on the type of value

Status: accepted · PR #5767

**Context** — Free values may contain commas and spaces (“3,5 days”, “12, rue de la Paix”), whereas a list of email addresses is usually separated by commas, semicolons or spaces.

**Decision** — The field takes a type, free text by default, or email:

- Enter validates the typed text in both; an email field also validates on comma, semicolon and space, which are then never typed in the text;
- a pasted list is split on line breaks and tabs, as copied from a document or from a column or a row of a spreadsheet, and also on the delimiters of an email field;
- in an email field, a pasted list with display names, as copied from a mail client (`Dupont, Marie <marie.dupont@example.com>; …`), keeps only the addresses: the ones between angle brackets, and the bare ones in between;
- leaving the input turns the typed text into a chip, unless the focus goes to a chip.

**Consequences** — Tab validates the text and moves to the next field in a single press. A free value is never split by a comma. Splitting an email field on commas, semicolons and spaces never cuts an address, which can contain none of them as an `<input type="email">` defines it: only display names can, and they are dropped when the addresses are between angle brackets. Without angle brackets, nothing tells a name from an invalid address: its pieces show as invalid chips.

**Rejected options** — Other delimiters, and Tab as a delimiter:

- the comma for every field: it splits free values;
- Tab validating the text without leaving the field: two presses to reach the next field, where Tab is expected to move on;
- the pipe or the CSV format for a pasted list: no common source separates values with pipes, CSV needs quotes to be parsed, and a copy from a spreadsheet gives tabs.

## 2026-12-18 — One Tab stop per chip

Status: deferred

**Context** — Every delete button, and the content of a truncated chip, is a Tab stop before the input: crossing a field with ten chips takes ten Tab presses or more. In Gmail, the input is the only Tab stop and the chips are reached with the arrow keys.

**Decision** — We keep one Tab stop per chip for now.

**Consequences** — In the meantime, crossing the field with Tab or Shift+Tab takes one press per chip.

**Revisit if** — The chip lets its delete button leave the tab order, and the tooltip of a truncated chip can show without a Tab stop of its own.

## 2026-12-18 — Selecting chips to copy their values

Status: deferred

**Context** — Users may want to copy one or several values of the field, to paste them in another one.

**Decision** — Not handled for now: chips cannot be selected, and their values cannot be copied.

**Revisit if** — A need comes up. Copying the focused chip is a small change. Selecting several chips is a larger one: a list of buttons cannot express a selection to screen readers, so the chips would need another structure, such as a listbox with several selected options.
