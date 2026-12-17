# reorder

## 2026-11-18 — The handle is a component that renders its own button

Status: accepted · PR #5497

**Context** — The handle has to be a design system button (`luButton`), which brings its own style without relying on global CSS. But `luButton` is a component, and Angular refuses two components on the same element: a handle set as an attribute on a `<button>` cannot carry `luButton`.

**Decision** — `<lu-reorder-handle>` is an element that renders its own `luButton="ghost"` button and its icon. Dragging starts from this button. Two sizes: `S` (default) and `XS`.

**Consequences** — Consumers choose neither the icon nor the content of the button. They can set a class on the element to place it.

**Rejected options** — None of the other options fits:

- Handle as an attribute on a `<button>`, with the button classes copied by hand: it relies on the global button CSS and duplicates what `luButton` computes.
- Handle as a directive: a directive has no template, whereas the move menu is defined in the handle template.

## 2026-11-18 — Handle disabled when its item cannot move anywhere

Status: accepted · PR #5497

**Context** — An item alone in its list, with no connected list accepting it, cannot be moved.

**Decision** — The handle button gets a real `disabled`, and dragging with a pointer no longer starts from the handle.

**Consequences** — The handle leaves the tab order. Screen readers still announce it as a disabled button in browse mode.

**Rejected options** — `aria-disabled`, which keeps the handle focusable: a tab stop that leads nowhere, and dragging with a pointer was still possible.

## 2026-11-18 — Focus and announcement only for an applied move

Status: accepted · PR #5497

**Context** — After a move, the handle of the item gets the focus back and its new position is announced. But the app's `(luReorder)` handler is the one that moves the item: it may refuse the move, or only apply it after an API call.

**Decision** — On the next render, focus and announcement only happen if the item has moved: within its list, it is at its new position; to another list, it has left its own. Otherwise, nothing happens.

**Consequences** — A move applied later, asynchronously, is neither announced nor followed by the focus.

**Rejected options** — Waiting for the list to change to announce an asynchronous move: the list would have to be watched for an unknown time, with a point at which to give up.

**Revisit if** — Apps move their items after an API call and need the announcement.

## 2026-11-19 — Keyboard shortcuts only from the handle and its menu

Status: accepted · PR #5753

**Context** — Moving an item with the keyboard requires knowing which item to move. A handle belongs to a single item and declares its shortcuts with `aria-keyshortcuts`.

**Decision** — Shortcuts are only handled when the focus is on a handle or in its open menu. Elsewhere in the page, Alt + arrows keep their native behavior.

**Consequences** — A keyboard user on the content of an item, such as its link, goes to its handle to move it.

**Rejected options** — None of the other ways to find the item fits:

- The item containing the focus: its content can use the same keys (Option + arrows move the caret by word or paragraph on Mac, Alt + ← goes back in the browser history), and nothing declares the shortcuts on that content.
- The item under the pointer: it changes as soon as the item moves or the page scrolls, it is neither visible nor announced, and it does not exist on touch screens.

**Revisit if** — A product needs to move items from another focusable element, such as the link of a card: a directive that the consumer sets on that element could declare the shortcuts and forward them to the handle.

## 2026-12-07 — Text not selectable while a handle is pressed

Status: accepted · PR #5850

**Context** — Once a drag has started, the CDK prevents selecting text. Between the press on a handle and the start of the drag, a few pixels later, moving the pointer still selects the text of the list.

**Decision** — While a handle is pressed, its list cannot have its text selected (`user-select: none`), in the CDK styles of Lucca Front, for every draggable list.

**Consequences** — Out of drag and drop, text selection stays native.

## 2026-12-07 — Drag preview and placeholder of a component styled in the CDK styles

Status: accepted · PR #5850

**Context** — The Angular CDK resets the padding and the background of its drag preview in a CSS layer that overrides the components. The background of a component can also hide the backgrounds of the drag preview and placeholder.

**Decision** — The CDK styles of Lucca Front hold a rule per component for its drag preview and placeholder: restoring its padding or its radius, making its background transparent.

**Consequences** — A value of the component, such as its padding, is written a second time, in the CDK styles.

**Rejected options** — None of the other options fits:

- `!important` on the padding of the component: `!important` is kept for utilities, and it would prevent apps from overriding the padding.
- Declaring the CDK layer before the Lucca Front layers: it would fix every drag preview at once, but it changes all of them, including the components that already render well.
