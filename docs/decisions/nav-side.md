# nav-side

## 2026-12-08 — The component lives in `@lucca-front/ng`, not in `@lucca/prisme`

Status: accepted

**Context** — New design system components go to `@lucca/prisme`. But `lu-nav-side` displays a translated text, the label of its mobile toggle (“Menu”), and `@lucca/prisme` has no translation mechanism.

**Decision** — The component is the `@lucca-front/ng/nav-side` entrypoint, with its own translations, next to `app-layout` that hosts it.

**Rejected options** — Two ways to stay in `@lucca/prisme`:

- Adding translations to `@lucca/prisme`: a project of its own, beyond this component.
- A required input for the toggle label: every application would translate the same word.

**Revisit if** — `@lucca/prisme` gets a translation mechanism.

## 2026-12-08 — Links are projected, not generated from inputs

Status: accepted

**Context** — Applications fill the navigation from data (the Lucca sitemap) and navigate their own way: Angular router, full page load, or an intercepted click.

**Decision** — The application writes its own `a` or `button` with `luNavSideLink`, inside `lu-nav-side-item` or `lu-nav-side-group`. The link takes its classes from its context (top level or inside a group), and closes the mobile menu on click.

**Consequences** — `routerLink`, `href` and click handlers are the application’s, with no navigation API to maintain here. Badges and custom icons are projected with the `navSideBadge` and `navSideIcon` attributes.

**Rejected options** — An `href` input on `lu-nav-side-item`: it would need a navigation output and a way to plug the router, for what native elements already do.
