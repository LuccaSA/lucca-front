# skeleton

## 2026-12-16 — Random widths drawn in CSS with `random()`

Status: accepted

**Context** — Text skeletons get a random width so that they look like real content. The Angular components drew it in TypeScript, each with its own range, while raw HTML skeletons stayed at full width: the two did not render alike. CSS `random()` is Baseline 2026 “newly available”, ahead of our “widely available” target.

**Decision** — The width is drawn in CSS, between two bounds, for HTML and Angular alike.

- A default range applies to every skeleton; a component only sets its own bounds when it needs another range. A fixed width still wins over the range.
- No draw where the length of a text sets the size of its component (button label, header action, impersonated name): a modifier keeps these lines at full width.
- Each line draws its own value, the same one wherever it is used on that line, so centered lines stay centered.
- A CSS variable set on any ancestor freezes the widths, for visual tests and stories. Angular skeletons also follow the freeze an app already sets through dependency injection, so its visual tests keep passing.
- A browser without `random()` shows the middle of the range.
- A decorative variation may rely on a “newly available” feature, as long as the fallback stays correct.

**Consequences** — A new skeleton varies by default; only lines whose text sets the size of a component opt out with a fixed width. Raw HTML skeletons without a width are no longer full width, and only the CSS variable freezes them. Templates no longer call a random function, so change detection sees stable values.

**Rejected options** — Three other ways to get there:

- Keep the draw in TypeScript: HTML and Angular keep rendering differently.
- Detect `random()` support in TypeScript: no visible gain, and a second code path that unit tests cannot reach.
- Wait for “widely available”: the consistency gain is postponed by about two years for a purely decorative feature.

**Revisit if** — `random()` reaches “widely available”: the midpoint fallback can go.

**Sources** — [CSS Values and Units Level 5, `random()`](https://drafts.csswg.org/css-values-5/#random). [MDN, `random()`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/random).
