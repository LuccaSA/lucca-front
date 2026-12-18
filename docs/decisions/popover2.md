# popover2

## 2026-12-10 — Keyboard navigation constrained by where the popover is rendered

Status: accepted

**Context** — The popover is rendered at the end of the document, far from its trigger in DOM order. The behavior of a native popover — Tab from the trigger enters the content, then goes on after the trigger — would require finding the element that follows the trigger, which a generic component cannot do reliably.

**Decision** — While the popover is open, Tab cycles between the trigger and the popover, and Shift+Tab or Escape leave it:

- in `hover+focus` mode, Shift+Tab from the trigger closes the popover;
- in `click` mode, Shift+Tab leaves the popover, which stays open.

It is not perfect, but it remains usable: standard keys always get out. This behavior is to be reworked as a priority, since the Angular CDK can render the popover right after its trigger (`inline` location). The target is to rely on the native behavior, and only add what it lacks to be fully accessible.

**Consequences** — Tab alone cannot move past an open popover. With a screen reader, the content is not read right after its trigger.

## 2026-12-10 — Trigger that also has its own action

Status: accepted

**Context** — A trigger can have its own action, for instance a link to another page, and also open a popover. Click is then kept for the action, and the popover opens on hover and focus (`hover+focus` mode). The specifications do not provide for two interactions on the same element: a native popover only opens from a button.

**Decision** — Putting the action and the popover on two separate elements is recommended. Only the tooltip is an exception, as it only describes its trigger. The `hover+focus` mode stays available, because these uses exist, provided the popover’s information is also available on the linked page: the popover is a shortcut, not the only access to this information.

**Consequences** — In `hover+focus` mode:

- with a screen reader, a visually hidden text tells how to enter the popover, opened on focus;
- on touch devices, without hover, a tap triggers the action, and the popover cannot be reached.

**Rejected options** — A popover as the only access to its information: an accessibility gap for anyone who cannot open it.

**Revisit if** — The standards provide for two interactions on the same element, for instance a popover opened on hover or focus of a link (the *interest invokers* proposal).
