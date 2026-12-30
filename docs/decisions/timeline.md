# timeline

## 2026-12-30 — The timeline renders the list from the templates of its steps

Status: accepted · PR #5996

**Context** — The list must keep real `<li>` elements, like the HTML version. `lu-timeline` also has to insert the fold toggle between two steps, leave the folded steps out, and render the current step twice in horizontal (its dot in the list, then its detail below).

**Decision** — Each `lu-timeline-step` exposes its content as an `<ng-template>`. `lu-timeline` renders the `<ol>` and one `<li>` per step, and passes the progress (past, current, future) through the template context.

**Consequences** — The step hosts never reach the DOM, and the consumer cannot break the list semantics. In return, no attribute (id, class, test hook) can be set on a `<li>`, and the pattern (template, `ngTemplateOutlet`, context) is less common in the repo.

**Rejected options** — Two structures where the consumer's elements are the list items:

- Step hosts with `role="listitem"`, like `progress-stepper`: simulated list items, and no place for the fold toggle between two projected steps.
- `<li luTimelineStep>`, like `tr[luDataTableRow]`: folded steps can only be hidden, the toggle has to live inside the first step, and a single `<ng-content>` cannot be rendered twice in horizontal.

## 2026-12-30 — New `.timeline2` class

Status: accepted · PR #5996

**Context** — The existing `.timeline` classes have a different DOM and options with no equivalent in the new component (`mod-number`, `timeline-step-title-action`, steps added between steps).

**Decision** — The new styles ship under `.timeline2`. The whole `.timeline` is deprecated in 22.3.0, options without equivalent included.

**Consequences** — Apps keep working until they migrate, and both styles coexist in the meantime.

**Rejected options** — Rewriting `.timeline`: a breaking change for every app using it.

## 2026-12-30 — The popover trigger is a button stretched over the step

Status: accepted · PR #5996

**Context** — The detail of past and future steps opens in a popover on hover and focus, and the whole step should be a hover target. Popover2 sets `aria-expanded` and `aria-controls` on its trigger.

**Decision** — The trigger is a `<button>` holding the label, stretched in CSS over the step and carrying the dot. The popover is anchored on the `<li>` (`luPopoverAnchor`). A step with neither detail nor description is plain text, without popover.

**Consequences** — The dot has two places in the CSS: on the button for past and future steps, on the `<li>` for the current one.

**Rejected options** — The `<li>` as trigger: it needs `tabindex`, `aria-expanded` is not allowed on a list item, and `role="button"` would take it out of the list count.

## 2026-12-30 — Keyboard trap of Popover2 fixed in Popover2

Status: deferred · PR #5996

**Context** — With `hover+focus`, Popover2 catches Tab to move the focus into the panel. The timeline popover has nothing focusable: the focus is trapped, and the content is not read.

**Decision** — The fix belongs to Popover2 (#5998), not to the timeline.

**Consequences** — Until then, keyboard users are trapped on past and future steps that have a popover.

**Revisit if** — #5998 is fixed: check the timeline popover with the keyboard and a screen reader.

## 2026-12-30 — A single `state` input, effective on the current step only

Status: accepted · PR #5996

**Context** — The current step can be late or failed. Past steps are done and future steps have not started, so neither state applies to them.

**Decision** — One `state: 'warning' | 'critical'` input. It only has an effect on the current step: set on another step, it is ignored without warning.

**Consequences** — A step cannot be late and failed at once, and a new state can be added without breaking the API. A `state` left behind when `current` moves on goes unnoticed.

**Rejected options** — Two choices set aside:

- Two booleans `warning` and `critical`: both can be true, `critical` already means something else in the property names glossary, and each new state adds a boolean.
- A dev mode warning on a non-current step: dropped for now.

## 2026-12-30 — Structured inputs for the step detail

Status: accepted · PR #5996

**Context** — The detail line depends on the progress (past tense for done steps, future otherwise) and on what is known: assignee, automatic step, date.

**Decision** — The step takes `assignee`, `automatic` and `date`, and the component picks the translated wording. Dates use `Intl.DateTimeFormat` with `LOCALE_ID`, in the short format, like date2.

**Consequences** — The wording is consistent across apps and translated. A detail outside these cases goes in `description`.

**Rejected options** — Projected content for the detail: each app would write and translate the wording, past and future forms included.

## 2026-12-30 — The timeline composes the horizontal layout

Status: accepted · PR #5996

**Context** — In horizontal, only the current step changes: its `<li>` shows the label, and its full content moves next to the dots. Past and future steps stay the same, popover included.

**Decision** — `lu-timeline` renders the current step's `<li>` with its label only, read from `step.label()`, and renders the step template once more after the list. The step template does not change. The repeated label is not hidden from screen readers: the list gives an overview, then the detail follows.

**Consequences** — The layout logic lives in `lu-timeline` only. The projected action is rendered in one place at a time.

**Rejected options** — Two ways to make the step aware of the layout, and hiding the repeated label:

- A `part` variable in the template context: three cases per progress, and an untyped contract between parent and child.
- A second template on the step: two `viewChild` and two templates to keep in sync.
- Hiding the repeated label with `aria-hidden`: it would split the label from its status badge, which must be read, and add nodes.

## 2026-12-30 — Horizontal on small screens, without input

Status: accepted · PR #5996

**Context** — The Prisme guideline shows the timeline horizontally on small screens, always. The switch changes the DOM, so CSS alone cannot do it.

**Decision** — `lu-timeline` is horizontal when `horizontal` is set or when the screen is narrower than `S`, through `injectMediaMinBreakpoint('S', true)`.

**Consequences** — Apps have nothing to do, and folding disappears on small screens. The screen width matters, not the container width. The HTML version cannot switch on its own: apps add `mod-horizontal`.

**Rejected options** — Two choices set aside:

- A `responsive` input, like DataTable: more API for a behavior the guideline imposes, and that pattern generates CSS classes rather than changing the DOM.
- Leaving it to apps: each one rebuilds the switch, and a forgotten one stays vertical on mobile.

## 2026-12-30 — Folding of past steps

Status: accepted · PR #5996

**Context** — Long vertical timelines push the current step down the page.

**Decision** — With `collapsable`, in vertical, beyond 5 steps, the past steps between the first one and the current one are folded behind a toggle, if there are at least 2 of them. Folded steps are not rendered.

**Consequences** — The first and current steps stay visible. A single folded step would not save space, so it stays displayed.

## 2026-12-30 — List size announced with the fold toggle

Status: deferred · PR #5996

**Context** — The fold toggle is a `<li>` of its own, and folded steps are not rendered: with 8 steps and 3 folded, screen readers announce a list of 6 items.

**Decision** — The count stays wrong for now.

**Rejected options** — Three fixes considered:

- Toggle inside the first step, with `aria-setsize` and `aria-posinset` on each step: tried, but the template, CSS, HTML and QA stories all had to be reworked for a single announcement.
- `aria-setsize` and `aria-posinset` on the steps only: the toggle keeps an item without a consistent position.
- `role="none"` on the toggle item: 5 items instead of 8, and a button directly in the list, which axe reports.

**Revisit if** — Screen reader users report the count, or the toggle has to move for another reason.
