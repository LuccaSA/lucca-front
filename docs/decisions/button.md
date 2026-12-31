# button

## 2026-12-22 — A button in success is disabled like a loading button

Status: proposed

**Context** — While the success check mark shows, `pointer-events: none` stops the mouse but not the keyboard: Enter or Space on the button, or Enter in a field, submits the form a second time.

**Decision** — A button in success is disabled exactly as a loading button is, with `aria-disabled` and its clicks blocked, as described in the entry below. With the native `disabled`, the button would lose the focus when `loading` turns into `success`.

**Consequences** — The success rendering stays the same. When focused, a critical or inverted ghost button no longer shows its label over the check mark. An application that keeps a button in success has to reset its `state` before the button can be used again.

## 2026-12-15 — A disabled button with a tooltip, a loading button and a disabled link stay focusable

Status: proposed

**Context** — The design system asks for a tooltip to explain why a button is disabled. A natively disabled button takes neither hover nor focus, so its tooltip never shows. A loading button was natively disabled too: the browser moves the focus out of it, and keyboard navigation starts over from the top of the page.

**Decision** — A disabled button that has a tooltip, and any loading button, is disabled with `aria-disabled="true"` instead of `disabled`. The component then blocks the click as a native `disabled` would: no click handler runs, the click does not bubble, and it triggers no default action, such as a form submission (implicit submission with Enter in a field included) or a link navigation. The disabled rendering stays the same, on hover and focus too. A link has no native disabled state, so a disabled link always uses `aria-disabled`. Without a tooltip, a disabled `<button>` keeps the native `disabled`.

**Consequences** — The button stays in the tab order and reacts to hover: its tooltip shows, and screen readers announce it as unavailable, with its description. A loading button keeps the focus. A disabled link keeps its `href`, which belongs to the application: it can still be opened from the context menu or dragged, unless the application removes the `href`. In HTML only, nothing blocks an `aria-disabled` button: the application has to ignore the action itself.

**Rejected options** — Two other ways to explain a disabled button:

- a wrapper that carries the tooltip around a natively disabled button: it changes the structure, puts a button inside an element exposed as a button, and the focus lands on an element that has neither the role nor the state of the button;
- `aria-disabled` on every disabled button: each one becomes a tab stop even when nothing explains why it is disabled, and the change breaks the selectors and tests of applications that look for the native attribute.

**Revisit if** — The design system wants every disabled button to stay focusable.

**Sources** — WAI-ARIA APG, [Focusability of disabled controls](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#focusabilityofdisabledcontrols): keeping some disabled controls focusable helps users discover them.
