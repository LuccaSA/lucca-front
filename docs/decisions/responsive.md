# responsive

## 2026-11-27 — Components can follow the width of a zone instead of the screen

Status: accepted

**Context** — With navigations and panels that open beside the content, the width of the screen no longer tells the width available to a component, but changing the width behaviour of existing components would change the rendering of every application.

**Decision** — The default width behaviour of a component stays the same, and an application opts in, component by component, to make it follow the width of a zone (container queries). The order of the cascade layers sets the priorities:

- The default rules, based on the screen, are in the `components` layer, with the base of the component.
- The component exposes a `responsive` mixin, called by the application, which writes in a `responsive` layer, between `components` and `mods`.
- Explicit mods (`mod-narrow`…) and contexts (`.dialog .footer`) stay in `mods`, above the mixin.
- Each state is complete: the state where it applies, and everywhere else the base values of the component, so the default rules can’t leak through. The base values a state changes are a mixin written next to the state (`notNarrow` beside `narrow`), included both in the variables of the component and in the complement.
- Outside any zone, no container query matches and the default behaviour applies.

**Consequences** — No breaking change, and the HTML version of components works the same, since everything relies on classes. Between the default rules, the mixin and the mods, the priority depends neither on specificity nor on the order of the stylesheets. The `responsive` layer is declared with the layers of Lucca Front, and again by each call of a mixin. The output of a call leaves the layer it is written in (`@at-root (without: layer)`): an application can write all its styles in `product`, the calls included, without its calls winning over the mods. An application that declares the order of the layers itself, before Lucca Front, must add `responsive` between `components` and `mods`: otherwise the layer is created after `utils`, and the mixin wins over the mods. A component that joins needs its width states as CSS variables, with the base values of each state grouped in a mixin. A state nested under a mod that sets the same variables (a breakpoint under `mod-filterPill`) can’t sit below that mod: it stays in `mods` next to it, with the values of the mod as its complement.

**Rejected options** — Two ways to replace the default behaviour:

- Disabling it with a module configuration (`@use … with`): Angular components load their own styles, so an application can’t configure them.
- Switching every component to container queries by default: a breaking change for every application.

Other ways to make the mixin win over the default rules:

- Zero specificity on the default rules (`:where()`), in the same layer as the mixin, whose states go back to the base with `revert-layer`: the priority depends on specificity and on the order of writing, and `revert-layer` goes back to the base of the component rather than to the value set by a mod or by another state on the same property.
- `@scope`: not yet supported by all the browsers Angular supports.
- Two sub-layers of `mods` (`mods.default` < `mods.responsive` < rules written in `mods` itself): robust to an older list of layers, but the priority of the rules outside the sub-layers has to be known, and the default rules are the base of the component rather than a mod.

## 2026-11-27 — A single zone named `zone`, declared on demand

Status: accepted

**Context** — A container query needs an ancestor declared as a container, and what matters with the new navigation is the width of the content, not of the direct parent of each component. A container also answers the container queries without a name, which applications already write.

**Decision** — `lu-main-layout` declares its content as a zone (`container-name: zone`, `container-type: inline-size`) when the application asks for it, with the `contentZone` input (the `mod-contentZone` class in HTML). The sidebar of `lu-main-layout` becomes a zone the same way, with the `sidebarZone` input (`mod-sidebarZone`), which also gives it a width when the layout is a row (20rem, `--components-mainLayout-sidebar-inlineSizeWide`). Elsewhere, an application declares the zone with the `pr-u-containerZone` utility, on the element that holds its content.

**Consequences** — The name `zone` is a public contract. An application switches to container queries in two steps: it declares the zone, then calls the mixin of each component. Declaring the zone also gives a container to the container queries without a name of the page, such as the `pr-u-displayNoneAtContainer*` utilities: the ones with no closer container start to follow the content. A zone measures its own width, not the one of its content: it must get its width from its parent or from an explicit value, otherwise it collapses to 0. This is why the sidebar, as wide as its content by default, gets a width with its zone. A dialog becomes a zone with the `zone` option of its configuration (`mod-zone`), except with the `fitContent` size. An overlay whose width comes from its content, such as a popover, becomes a zone only through an element with an explicit width inside, carrying the utility. Any other component in an overlay or outside any zone keeps the default behaviour. The zone only measures its width: queries on the height would need `container-type: size`, so a zone with an explicit height.

**Rejected options** — Two other ways to declare the zone:

- On the content of `lu-main-layout` by default: a container query without a name, written by an application without a container around it, would start to follow the content and change the rendering.
- A zone per component, declared automatically on its parent with `:has()`: it measures the parent, not the space available, and multiplies containers.

## 2026-11-27 — Scope of a targeted call wrapped in `:where()`

Status: accepted

**Context** — An application can call a mixin for every footer, then for the footers of a given place.

**Decision** — `$scope` targets the components inside an element, written `:where(<scope>) .footer`: the scope doesn’t count in specificity, and a targeted call wins over the global one by being written after it.

**Consequences** — To target a single component, the application puts a class on its parent. In the stylesheet of a component with the default encapsulation of Angular, the scope is `$scope: ':host'`: the mixin writes `:where(:host) ::ng-deep`, so the call keeps the same specificity and reaches the child components. Without it, Angular adds its attribute to the selector, which raises the specificity and limits the call to the template of the component.

**Rejected options** — Other ways to scope:

- A plain descendant selector (`.myPage .footer`): its weight depends on the scope written, a class or several, so two calls compete by their selectors instead of their order.
- `@scope`: explicit and independent of the order, but not yet supported by all the browsers Angular supports.
- A shared mixin wrapping the call in `:where(:host) ::ng-deep` for encapsulated components: one more module to load, where a value of `$scope` keeps the call the same everywhere.

**Revisit if** — `@scope` is supported by all the browsers Angular supports.

## 2026-11-27 — A minimum and a maximum per state, written with `media.query`

Status: accepted

**Context** — An application may need to move the breakpoint of a state, turn it the other way, limit it to a range, or switch between `@media` and `@container`, and the mixin must stay readable by the team.

**Decision** — Each state takes a minimum, a maximum and an inversion, prefixed by the name of the state, even when the component has a single one (`$narrowMin`, `$narrowMax`, `$narrowInverted`). The minimum and the maximum are a named breakpoint, a value or `null`. The state applies from the minimum and below the maximum: one of them gives a side, both give a range. The default breakpoint of a state applies only when neither side is set, so setting one side never keeps the default of the other. The inversion moves the state to the other side, or to both ends of the range. The names tell which state is set and the direction of its breakpoint, without knowing the component.

`media.query` and `container.query` take the pair: `(null, 'XS')` below XS, `('S', null)` from S, `('XS', 'S')` the range, and `$inverted` the complement. A pair in the wrong order is a compilation error, where `between` keeps putting its breakpoints in order. A single breakpoint still targets from that breakpoint up. The mixin of a component writes each state with two of them: the state, and the base values on the complement. Each condition is a `min-width` or its negation, so the two never overlap or leave a gap, even on the pixel of the breakpoint.

Named breakpoints are written in `em` in `@media` and in `rem` in `@container`: in a container query, `em` would follow the font size of the zone, `rem` follows the one of the page. Both keep a component narrow earlier when the user enlarges the text; explicit values keep their unit.

The name of a state tells what the component does (`vertical`, `narrow`, `compact`, `wide`), never a width: the width only comes from its breakpoints, chosen for each component. `narrow` is below XXS on one component and below XS on another; within a component that has both, `narrow` is narrower than `compact`.

`$at` is always the first parameter and is passed without its name (`responsive('container')`), like the breakpoint of `media.max('XXS')`. The other parameters are named, and written only to change their default value.

**Consequences** — The mixin of a component reads from top to bottom, with no shared helper beyond `media.query`, and a range needs no code in the component. The defaults are set at the top of the mixin rather than in its signature, and a single state can’t be turned off on its own: `none` turns off all of them. The default breakpoints are written once, read both by the mixin and by the default rules of the component, and not exposed to applications. `$inverted` replaces `$max` in `media.query` and `container.query`: a breaking change for a direct call with `$max`. `between` stays the readable way to target a range.

**Rejected options** — Other ways to set the breakpoints of a state:

- A breakpoint and an inversion per state (`$narrowBreakpoint`, `$narrowInverted`): the direction of the breakpoint depends on the state, `narrow` below and `wide` above, and the call doesn’t show it.
- `$min` and `$max` without the name of the state for a component with a single state: the call doesn’t show which state it sets.
- A rule written by the application after the call, with the exported state mixins: it asks the application to know the layer and the specificity to use.
- A shared engine that generates the states and their complement from maps of declarations: shorter components, but too hard to read and maintain for the team.

## 2026-12-04 — Layouts follow a zone named `main`

Status: accepted

**Context** — `lu-main-layout` and the approbation inbox decide their own layout (a row or a column, the list alone or beside the detail) from their whole width. The `zone` they declare is inside them, so it can’t measure them.

**Decision** — `lu-app-layout` declares its main area as a zone named `main` when the application asks for it, with the `mainZone` input (the `mod-mainZone` class in HTML). The mixins of the layouts (`mainLayout`, `approbationInbox`) read this zone by its name by default, `$containerName` changes it. The other components keep following the nearest zone. Inside the approbation inbox, the header of the detail follows the nearest zone too, since it only depends on the width of its column.

**Consequences** — The name `main` is a public contract, like `zone`. The main area is a cell of the grid of `lu-app-layout`: it gets its width from the grid and doesn’t collapse, and it measures the space left to the page beside the navigation. An application without `lu-app-layout` declares no `main` zone for now. `mod-wideM` of `lu-main-layout` only moves the default breakpoint, on the screen: with a container query, the application sets the breakpoint in its call, with `$scope` to target a page. A global call also aligns the layouts that have `mod-wideM`. The approbation inbox switches at 44rem of the `main` zone by default, the width from which its detail keeps at least 400px beside the list; the application sets the same breakpoint for its layout.

**Rejected options** — Other ways for the layouts to follow the width:

- The `zone` declared by `lu-main-layout`: it measures its content, not the layout itself.
- `mod-wideM` in the mixin: the call already sets the breakpoint.
- A utility to declare the `main` zone outside `lu-app-layout`: the zone belongs to `lu-app-layout`, a high-level component that must work on its own, without an application rebuilding part of it elsewhere.

## 2026-12-07 — The margins of the page follow the zone with a single call

Status: accepted

**Context** — The horizontal margins of the page are shared by several components: the containers, the footer, the page header, the horizontal navigation. The vertical margins of the blocks of `lu-main-layout` go with them. If each component makes them follow the zone on its own, a page loses its alignment as soon as one component doesn’t follow the same breakpoint.

**Decision** — The margins of the page follow the zone when the application asks for it, with a single call: the `responsive` mixin of the container. It has two states: `wide`, the horizontal margins, 32px from S, and `spacedBlocks`, the vertical margins of the blocks, 24px from XS. The footer and the page header take their horizontal margin from the variable of the containers: their own mixins no longer touch the margins.

**Consequences** — Everything stays aligned, whatever the breakpoint chosen. Without this call, the margins follow the screen, even when the application calls the mixins of the footer or of the page header. The default rendering doesn’t change. The `wide` mixin of the footer and of the page header is deprecated. Contexts keep the upper hand, such as the footer of a dialog.

**Rejected options** — Other ways to make the margins follow the zone:

- A state for the margins in the mixin of each component: the application would have to call all of them, with the same breakpoint, and forgetting one breaks the alignment of the page.
- Leaving the margins on the screen: when the zone gets narrower, margins that follow the screen make no sense.

## 2026-12-07 — The default will switch once applications follow the zone

Status: accepted

**Context** — Following the zone is optional, so that existing applications don’t change.

**Decision** — Once the teams have adopted it, the most common settings (zone followed, breakpoints) become the default, in a major version. The applications that keep the former behavior do so with a single line of configuration.

**Consequences** — The switch is a breaking change, announced and planned. Choosing the new default requires knowing which settings the applications use.
