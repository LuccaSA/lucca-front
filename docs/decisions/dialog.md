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
