# mobile-navigation

## 2026-12-08 — The counter is positioned in the `mods` layer

Status: accepted

**Context** — The counter of a link is a numeric badge placed over the icon. As HTML, the `mobileNavigation` styles come after the `numericBadge` ones in the global CSS and win. With Angular components, the `lu-numeric-badge` styles are injected after those of `lu-mobile-navigation`, in the same `components` layer, and reset its position and colors.

**Decision** — The `.mobileNavigation-list-item-link-counter` rules move to the `mods` layer, outside the `component` mixin.

**Consequences** — The counter is placed the same way whatever the loading order of the styles. A project that only includes the `component` mixin no longer gets the counter styles.

**Rejected options** — A more specific selector (`.mobileNavigation-list-item-link .mobileNavigation-list-item-link-counter`): it nests component names, which the SCSS rules forbid, and only wins by specificity until the next conflict.
