# dialog

## 2026-12-08 — Dialogs built on the CDK, modal by default

Status: accepted

**Context** — A dialog opens over the page and over other layers (popovers, tooltips, other dialogs), keeps focus inside it, and hides the page from assistive technologies when it is modal.

**Decision** — Dialogs rely on the Angular CDK dialog, not on the native `<dialog>` element:

- A dialog is modal by default: `aria-modal`, backdrop, page hidden from assistive technologies, page scroll locked. An option makes it non-modal: without a backdrop, the page stays reachable with the keyboard and assistive technologies.
- Escape and backdrop click are handled by Lucca Front rather than by the CDK: they go through the same checks as the other ways to close.

**Consequences** — Stacking between dialogs, popovers and tooltips stays handled by the CDK.

**Rejected options** — The native `<dialog>` element: it renders in a layer above every `z-index`, which would have required moving everything that must be able to show over a dialog into that layer too, while the CDK already handles stacking.

**Revisit if** — The CDK or Angular rely on the native `<dialog>` element.

## 2026-12-08 — Focus, accessible name and trigger of a dialog

Status: accepted

**Context** — On opening, focus must move into the dialog and the dialog must be announced by its name. On closing, users must get back to where they were.

**Decision** — Focus and name follow the APG Dialog pattern, with choices specific to Lucca Front:

- By default, focus goes to the first focusable element, the header close button: this target fits almost every time, and the dialog can be closed right away without moving focus.
- In a form dialog, an option moves focus to the first field, or to a designated field: filling the form starts without tabbing.
- Other targets remain possible depending on the content: the first heading, the dialog itself, or a designated element.
- The accessible name is the header `h1`, kept in sync if it changes. Without a header, a label passed as an option replaces it.
- The trigger is a `<button>` with `aria-haspopup="dialog"`, as our RGAA audits recommend.

**Consequences** — On closing, focus returns to the element that had it on opening. Two other consequences:

- An alert (`alertdialog` role) has no close button: focus goes to the first focusable element of its content.
- With focus in a field, the text placed before it is not read: a useful instruction goes into the field label or help, or describes the dialog (`aria-describedby`).

**Sources** — APG, [Dialog (Modal) Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

## 2026-12-08 — A routed dialog follows its route

Status: accepted

**Context** — A dialog can open from a URL. Its lifecycle must then follow the router without turning it into a page.

**Decision** — The router drives opening and closing the dialog:

- The dialog route is a child route of the page. How the dialog displays (mode, size) is defined in the route, not in the URL.
- By default, closing the dialog navigates to the parent route, keeping the query params. The CDK does not close a routed dialog on navigation: only deactivating its route closes it.
- The router exit guards apply to every exit without a result: navigation, close button, Escape, backdrop. Closing with a result, like a submission, does not trigger them.
- Optionally, a change of route params closes the dialog and reopens it with the new params. A navigation between child routes inside the dialog does not reopen it.

## 2026-12-08 — A routed dialog opens over a page

Status: proposed

**Context** — A routed dialog opens and closes through navigations. It must not be treated as a page for all that, neither by users nor by the mechanisms that react to page changes. See also the decision “A page change is a new history entry” (`navigation.md`).

**Decision** — A routed dialog is a dialog opened over a page, not a page:

- It always shows over the page it can be opened from. Without a valid page underneath, it does not open.
- It opens from a button: it is still a dialog, and the route is only a shortcut.
- Its URL only opens the first step of a flow: later steps cannot be reached directly.
- Opening it from its URL shows it and places focus as if its trigger had been activated.
- Browser history replays openings and closings as if the triggers had been activated: Back closes an open dialog, and reopens it after it was closed.
- On closing, focus goes to the element that opened the dialog, if it still exists and can take focus. Otherwise, it goes to a target provided by the application, or failing that to the start of the layer underneath: the dialog still open, or the page. A dialog opened from its URL has no trigger element.

**Consequences** — Two consequences:

- Opening from a button loses the gestures specific to links (new tab, copy address). The URL can still be shared from the address bar once the dialog is open.
- Leaving a dialog, in any way, loses its state, steps included: when the loss matters, an exit guard asks for confirmation.

**Rejected options** — Returning focus to the trigger even when the dialog was opened from its URL: users never saw the page and would land in the middle of it without context, several triggers can open the same dialog, and the trigger may not be loaded (pagination) or not visible.

## 2026-12-08 — A dialog title reflects its view and takes focus when the view changes

Status: proposed

**Context** — The content of an open dialog can be replaced: steps, content depending on a status, previous/next between items, routed sub-views. Focus then stays on the activated button, or is lost if the button is gone, and nothing announces the new content.

**Decision** — The `h1` of a dialog is its equivalent of the page title: it names the dialog and always reflects its current view.

- When the view is replaced, the `h1` is updated and takes focus. It is focusable by script (`tabindex="-1"`).
- The displayed text of the `h1` can stay the same: what it announces must reflect the view, starting with what is displayed.
- Its focus indicator is kept, and shown according to `:focus-visible`: after a keyboard action, not after a click.
- Previous/next between items, with or without a URL, is a change of view: the dialog stays open, without closing or opening animation, and is not announced again.
- Going to another item from the dialog (a related item, for instance) closes the dialog and opens a new one.

**Consequences** — The accessible name of the dialog follows its view. Three other consequences:

- A dialog whose view can change has an `h1`, which varies with it.
- To chain several previous/next, keyboard users go back to the button each time.
- For previous/next, a change of route params no longer closes the dialog to reopen it.

**Rejected options** — Duplicating the title in a hidden element, as for pages: the `h1` is already displayed, and duplicating it would have it read twice while making the focus indicator invisible.
