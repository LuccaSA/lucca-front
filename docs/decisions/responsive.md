# responsive

## 2026-11-27 — Components can follow the width of a zone instead of the screen

Status: accepted

**Context** — With navigations and panels that open beside the content, the width of the screen no longer tells the width available to a component, but changing the width behaviour of existing components would change the rendering of every application.

**Decision** — The default width behaviour of a component stays the same, and an application opts in, component by component, to make it follow the width of a zone (container queries):

- The default rules, based on the screen, have zero specificity (`:where()`), which is what `:where()` was specified for: defaults a library ships and its users override.
- The component exposes a `responsive` mixin, called by the application, which writes in the same layer with the specificity of the component class.
- Each state is complete: the state where it applies, and everywhere else the base values (`revert-layer`), so the default rules can’t leak through.
- Explicit mods (`mod-narrow`…) and contexts (`.dialog .footer`) keep priority over the mixin.
- Outside any zone, no container query matches and the default behaviour applies.

**Consequences** — No breaking change, and the HTML version of components works the same, since everything relies on classes. A component that joins needs its width states as CSS variables, and its mixin lists by hand the variables to send back to their base values: a forgotten one lets the default behaviour leak through.

**Rejected options** — Two ways to replace the default behaviour:

- Disabling it with a module configuration (`@use … with`): Angular components load their own styles, so an application can’t configure them.
- Switching every component to container queries by default: a breaking change for every application.

Two ways to make the mixin win over the default rules, instead of zero specificity with `revert-layer`:

- Sub-layers, one for the default rules and one for the mixin: the priority no longer depends on specificity, but `revert-layer` in the mixin only skips its own sub-layer and falls back on the default rules. Each state would have to repeat the base values of the component, which can drift apart from them.
- `@scope`: not yet supported by all the browsers Angular supports.

A mixin naming the intent (`resetSpecificity`) instead of writing `:where()`: it hides a native CSS feature behind a name to learn, while the compiled CSS still shows `:where()`, and it doesn’t fit the cases where only part of the selector has zero specificity.

## 2026-11-27 — A single zone named `zone`, declared on demand

Status: accepted

**Context** — A container query needs an ancestor declared as a container, and what matters with the new navigation is the width of the content, not of the direct parent of each component. A container also answers the container queries without a name, which applications already write.

**Decision** — `lu-main-layout` declares its content as `container: zone / inline-size` when the application asks for it, with the `contentZone` input (the `mod-contentZone` class in HTML). An application with its own layout declares the same name on the element that holds its content.

**Consequences** — The name `zone` is a public contract. An application switches to container queries in two steps: it declares the zone, then calls the mixin of each component. Declaring the zone also gives a container to the container queries without a name of the page, such as the `pr-u-displayNoneAtContainer*` utilities: the ones with no closer container start to follow the content. A component in an overlay or outside any zone keeps the default behaviour.

**Rejected options** — Two other ways to declare the zone:

- On the content of `lu-main-layout` by default: a container query without a name, written by an application without a container around it, would start to follow the content and change the rendering.
- A zone per component, declared automatically on its parent with `:has()`: it measures the parent, not the space available, and multiplies containers.

## 2026-11-27 — Scope of a targeted call wrapped in `:where()`

Status: accepted

**Context** — An application can call a mixin for every footer, then for the footers of a given place.

**Decision** — `$scope` targets the components inside an element, written `:where(<scope>) .footer`: the scope doesn’t count in specificity, and a targeted call wins over the global one by being written after it.

**Consequences** — To target a single component, the application puts a class on its parent. In the stylesheet of a component with the default encapsulation of Angular, the scope is `$scope: ':host'`: the mixin writes `:where(:host) ::ng-deep`, so the call keeps the same specificity and reaches the child components. Without it, Angular adds its attribute to the selector, which raises the specificity and limits the call to the template of the component.

**Rejected options** — Other ways to scope:

- A plain descendant selector (`.myPage .footer`): it weighs as much as `.dialog .footer`, and a footer of a dialog inside the scope would lose the margins of the dialog.
- `@scope`: explicit and independent of the order, but not yet supported by all the browsers Angular supports.
- A shared mixin wrapping the call in `:where(:host) ::ng-deep` for encapsulated components: one more module to load, where a value of `$scope` keeps the call the same everywhere.

**Revisit if** — `@scope` is supported by all the browsers Angular supports.

## 2026-11-27 — One breakpoint or one range per state, written with `media.query`

Status: accepted

**Context** — An application may need to move the breakpoint of a state, limit it to a range, invert it, or switch between `@media` and `@container`, and the mixin must stay readable by the team.

**Decision** — Each state takes a breakpoint and an inversion (`$narrowBreakpoint`, `$narrowInverted`…; `$breakpoint` and `$inverted` for a component with a single state). The breakpoint is a named breakpoint or a value, or a pair of them for a range (`('XS', 'S')`): the state then applies inside the range, and `$inverted` moves it to both ends.

`media.query` and `container.query` follow the same rule: a breakpoint targets from that breakpoint up, a pair targets the range, and `$inverted` targets the complement. The mixin of a component writes each state with two of them: the state on one side, the base values on the other.

`$at` is always the first parameter and is passed without its name (`responsive('container')`), like the breakpoint of `media.max('XXS')`. The other parameters are named, and written only to change their default value.

**Consequences** — The mixin of a component reads from top to bottom, with no shared helper beyond `media.query`, and a range needs no code in the component. `$inverted` replaces `$max` in `media.query` and `container.query`: a breaking change for a direct call with `$max`. `between` stays the readable way to target a range.

**Rejected options** — Other ways to write a range:

- A second parameter (`$breakpoint2`, `$between`): one more parameter per state, where the breakpoint can carry the range.
- A rule written by the application after the call, with the exported state mixins: it asks the application to know the layer and the specificity to use.
- A shared engine that generates the states and their complement from maps of declarations: shorter components, but too hard to read and maintain for the team.

## 2026-11-27 — Height and remaining components set aside

Status: deferred

**Context** — The first version covers the components whose width states are, or can easily be, CSS variables: footer, section, segmentedControl, emptyState, fieldset, highlightSection, fancyBox, dateRangeField.

**Decision** — filterBar, pageHeader, indexTable, errorPage, mainLayout and approbationInbox come later, as do queries on the height: in a zone, they require `container-type: size`, so a zone with an explicit height.

**Consequences** — Adding a component or a parameter to a mixin is not a breaking change; removing one is.

**Revisit if** — An application needs one of these components to follow its zone, or a height-based behaviour.
