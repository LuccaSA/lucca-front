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

**Consequences** — The name `zone` is a public contract. An application switches to container queries in two steps: it declares the zone, then calls the mixin of each component. Declaring the zone also gives a container to the container queries without a name of the page, such as the `pr-u-displayNoneAtContainer*` utilities: the ones with no closer container start to follow the content. A component in an overlay or outside any zone keeps the default behaviour. The zone only measures its width: queries on the height would need `container-type: size`, so a zone with an explicit height.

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

## 2026-11-27 — A minimum and a maximum per state, written with `media.query`

Status: accepted

**Context** — An application may need to move the breakpoint of a state, turn it the other way, limit it to a range, or switch between `@media` and `@container`, and the mixin must stay readable by the team.

**Decision** — Each state takes a minimum, a maximum and an inversion, prefixed by the name of the state, even when the component has a single one (`$narrowMin`, `$narrowMax`, `$narrowInverted`). The minimum and the maximum are a named breakpoint, a value or `null`. The state applies from the minimum and below the maximum: one of them gives a side, both give a range. The default breakpoint of a state applies only when neither side is set, so setting one side never keeps the default of the other. The inversion moves the state to the other side, or to both ends of the range. The names tell which state is set and the direction of its breakpoint, without knowing the component.

`media.query` and `container.query` take the pair: `(null, 'XS')` below XS, `('S', null)` from S, `('XS', 'S')` the range, and `$inverted` the complement. A pair in the wrong order is a compilation error, where `between` keeps putting its breakpoints in order. A single breakpoint still targets from that breakpoint up. The mixin of a component writes each state with two of them: the state, and the base values on the complement. Each condition is a `min-width` or its negation, so the two never overlap or leave a gap, even on the pixel of the breakpoint.

Named breakpoints are written in `em` in `@media` and in `rem` in `@container`: in a container query, `em` would follow the font size of the zone, `rem` follows the one of the page. Both keep a component narrow earlier when the user enlarges the text; explicit values keep their unit.

The name of a state tells what the component does (`vertical`, `narrow`, `compact`, `wide`), never a width: the width only comes from its breakpoints, chosen for each component. `narrow` is below XXS on one component and below XS on another; within a component that has both, `narrow` is narrower than `compact`.

`$at` is always the first parameter and is passed without its name (`responsive('container')`), like the breakpoint of `media.max('XXS')`. The other parameters are named, and written only to change their default value.

**Consequences** — The mixin of a component reads from top to bottom, with no shared helper beyond `media.query`, and a range needs no code in the component. The defaults are set at the top of the mixin rather than in its signature, and a single state can’t be turned off on its own: `none` turns off all of them. `$inverted` replaces `$max` in `media.query` and `container.query`: a breaking change for a direct call with `$max`. `between` stays the readable way to target a range.

**Rejected options** — Other ways to set the breakpoints of a state:

- A breakpoint and an inversion per state (`$narrowBreakpoint`, `$narrowInverted`): the direction of the breakpoint depends on the state, `narrow` below and `wide` above, and the call doesn’t show it.
- `$min` and `$max` without the name of the state for a component with a single state: the call doesn’t show which state it sets.
- A rule written by the application after the call, with the exported state mixins: it asks the application to know the layer and the specificity to use.
- A shared engine that generates the states and their complement from maps of declarations: shorter components, but too hard to read and maintain for the team.
