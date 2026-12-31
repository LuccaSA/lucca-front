# dialog

**Sommaire**

- Import
- Basic Usage
- API Reference
  - DialogContentComponent (component)
  - DialogFooterComponent (component)
  - DialogHeaderAction (directive)
  - DialogHeaderSubtitle (directive)
  - DialogHeaderComponent (component)
  - DialogRoutingContainerComponent (component)
  - DialogComponent (component)
  - DialogCloseDirective (directive)
  - DialogDismissDirective (directive)
  - DialogOpenDirective (directive)
  - Providers
  - Injection tokens
  - Services
- Related files
- Changelog
  - 22.0.0
  - Notes de release (ZeroHeight)

> Dialog window opened by a service or a directive, with header, content and footer, in several sizes or as a drawer.

## Import

```typescript
import { DialogContentComponent, DialogFooterComponent, DialogHeaderAction, DialogHeaderSubtitle, DialogHeaderComponent, DialogRoutingContainerComponent, DialogComponent, DialogCloseDirective, DialogDismissDirective, DialogOpenDirective } from '@lucca-front/ng/dialog';
```

## Basic Usage

```html
<div class="dialog_backdrop"></div>
<div role="dialog" aria-modal="true" aria-labelledby="dialogInsideHeaderTitle1" class="dialog "> <div class="dialog-inside"> <form class="dialog-inside-formOptional"> <header class="dialog-inside-header"> <button type="button" class="dialog-inside-header-button button"> <span class="lucca-icon icon-signClose" aria-hidden="true"></span> <span class="pr-u-mask">Fermer</span> </button> <div class="dialog-inside-header-container"> <h1 class="dialog-inside-header-container-title" id="dialogInsideHeaderTitle1">Title</h1> </div> </header> <div class="dialog-inside-content">dialog</div> <footer class="dialog-inside-footer footer"> <div class="footer-actions"> <button type="submit" class="button">Action</button> <button type="button" class="button mod-ghost">Action</button> </div> </footer> </form> </div>
</div>
```

## API Reference

### DialogContentComponent (component)

**Selector:** `lu-dialog-content`

### DialogFooterComponent (component)

**Selector:** `lu-dialog-footer`

### DialogHeaderAction (directive)

**Selector:** `[dialogHeaderAction]`

### DialogHeaderSubtitle (directive)

**Selector:** `[dialogHeaderSubtitle]`

### DialogHeaderComponent (component)

**Selector:** `lu-dialog-header`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |

### DialogRoutingContainerComponent (component)

**Selector:** `lu-dialog-routing-container`

### DialogComponent (component)

**Selector:** `lu-dialog`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `stacked` | `stacked` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `fancyIllustration` | `fancyIllustration` | `'approval' \| 'checklist' \| 'email' \| 'install' \| 'mapping' \| 'save' \| 'users' \| 'welcome' \| 'payment-card'` | `'welcome'` | — | — | — |
| `fancyIllustrationUrl` | `fancyIllustrationUrl` | `string \| null` | `null` | — | — | — |

### DialogCloseDirective (directive)

**Selector:** `[luDialogClose]`

### DialogDismissDirective (directive)

**Selector:** `[luDialogDismiss]`

### DialogOpenDirective (directive)

**Selector:** `[luDialogOpen]`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `dialog` | `luDialogOpen` | `TemplateRef<void>` | — | ✅ | — | — |
| `luDialogConfig` | `luDialogConfig` | `LuDialogConfig<unknown>` | — | — | — | — |

### Providers

| Fonction | Signature | Description |
|----------|-----------|-------------|
| `provideDialogRoutingReuseStrategy` | `(): EnvironmentProviders` | — |
| `configureLuDialog` | `(): EnvironmentProviders` | — |
| `provideLuDialog` | `(): Provider` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_DIALOG_HEADER_TRANSLATIONS` | `unknown` | — |
| `DIALOG_ROUTE_CLOSE_TRIGGER` | `DialogRouteCloseTrigger` | — |
| `DIALOG_ROUTE_DISMISS_TRIGGER` | `DialogRouteDismissTrigger` | — |
| `DIALOG_ROUTE_CONFIG` | `DialogRouteConfig<unknown>` | — |

### Services

#### LuDialogService

- `open<C, TData = LuDialogData<C>>(config: LuDialogConfig<C, NoInfer<TData>>): LuDialogRef<C, TData>`

## Related files

- 📝 [Code & implementation](./dialog.component.md)
- 🎨 [Design guidelines](./dialog.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-overlays-dialog-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.0.0

`DialogComponent` :
  ~ `stacked` : transform booleanAttribute → luBooleanAttribute

### Notes de release (ZeroHeight)

#### 22.2.0

##### Changed

- `injectDialogData<T | null>()` keeps `null` and `undefined` in its type, so a dialog opened with `data: null` sees its data as nullable.

#### 22.1.4

##### Fixed

- A routed dialog asks its `canClose` and `canDismiss` before being dismissed with its close button, Escape or a backdrop click.
- When `canClose` or `canDismiss` fails, the dialog stays open and reports the error to the application `ErrorHandler`.
- A dialog closed before the next render no longer leaves the page scroll locked.
- A dialog opened with `modal: false` no longer hides the rest of the page from assistive technologies, and Tab can leave it.
- A dialog opened from a dropdown item keeps the focus, and gives it back to the dropdown trigger when it closes.
- The accessible name follows the `lu-dialog-header` title when it changes, appears or disappears.

#### 22.1.2

##### Fixed

- Leaving a routed dialog through the router (link, browser back button) no longer throws `EmptyError` when one of its `canDeactivate` guards completes without a value: the navigation is cancelled and the dialog stays open.

#### 22.1.1

##### Fixed

- A routed dialog no longer closes when one of its `canDeactivate` guards completes without a value (header close button, Escape key and backdrop click).

#### 22.0.6

##### Fixed

- Routed dialogs now run their `canDeactivate` guards when dismissed with Escape or a backdrop click.

#### 22.0.3

##### Fixed

- Dialog can now be opened from a trigger that is destroyed by the same click.

#### 22.0.1

##### Fixed

- Routed dialog stays open on history navigation as long as its route is still active.
- `dialog-inside-header-actionOptional` is now placed in its own grid area.

#### 22.0.0

##### Added

- `surfaceDefault` option in the dialog config to display the dialog on a neutral background (`mod-surfaceDefault`).
- `canDismiss` option in the dialog config: a hook to allow or block closing without requiring a component instance, suitable for template-based dialogs, unlike `canClose`.

##### Fixed

- Scroll is no longer left blocked when a routed dialog is closed.
- Stacking context is now set on the overlay wrapper instead of the backdrop's parent, so overlays opened from a dialog are no longer hidden.
- `mod-fancy` padding.

#### 21.4.1

##### Fixed

- Dialog title `aria-labelledby` now stays in sync when the title appears, disappears or is swapped after the dialog is opened.
- Content height no longer overflows when the dialog hosts tabs.

#### 21.3.0

##### Added

- `aria` attributes on the dialog trigger.
- `DIALOG_FANCY_ILLUSTRATION` constant and `DialogFancyIllustration` type are now publicly exported.

##### Fixed

- Optional form handling inside a dialog.

#### 21.2.3

##### Added

- Subtitle support in the cover layout of the dialog header, through a dedicated slot.

#### 21.2.2

##### Fixed

- Size of the `mod-fancy` dialog.

#### 21.2.1

##### Fixed

- Padding of the `mod-fancy` dialog.

#### 21.2.0

##### Added

- `mod-fancy` dialog variant, with a configurable illustration URL.
- `maxContent` size, and `fromBottom` behaviour for the `S` drawer.

##### Fixed

- Position of the close button and UI of the dialog buttons.

#### 21.1.3

##### Fixed

- Rendering of stacked dialogs.

#### 21.1.0

##### Added

- `resize()` method on the dialog reference, with an animation option.
- `provideDialogRoutingReuseStrategy()` provider for dialogs opened through routes.

##### Changed

- `intl` input now accepts partial overrides that are merged with the default translations.

#### 21.0.4

##### Fixed

- Layout of the dialog header.
- `display` is no longer forced with `!important`.
- Outlet configuration is applied to the parent route in the dialog factories.

#### 21.0.3

##### Fixed

- Selector used by the dialog routing.
- Double gap when the dialog has no action.

#### 21.0.0

##### Changed

- Radius, margins and nesting of the dialogs.

#### 20.3.4

##### Changed

- Close button now relies on `luButton`.

##### Fixed

- Overflow of long dialog titles.

#### 20.3.3

##### Fixed

- `canMatch` is applied on the main route so sibling routes are reached correctly.

#### 20.3.1

##### Fixed

- Shadow of the dialog footer.

#### 20.3.0

##### Added

- A dialog can display a component given through the router.
- `XXL` drawer variant.

##### Fixed

- `canDeactivate` is called the expected number of times.

#### 20.2.2

##### Fixed

- `focus-visible` state while scrolling inside a dialog.

#### 20.2.1

##### Fixed

- `NoInfer` added on the dialog `data` typing.

#### 20.2.0

##### Added

- Content slot for the dialog actions.

#### 20.1.3

##### Fixed

- Scroll inside dialogs opened through routing.

#### 20.1.1

##### Fixed

- Missing public exports.

#### 20.1.0

##### Added

- The `data` config type can now be overridden.

#### 19.3.3

##### Fixed

- Overlay detachments are treated as a dismissal, and the `submitting` event is emitted reliably.

#### 19.3.0

##### Added

- `canDeactivate` guards are supported in `dialogRoutingConfig`.

#### 19.1.1

##### Fixed

- Closing a dialog that contains a popover.

#### 18.3.3

##### Fixed

- `_addAriaLabelledBy` call in the dialog header is now null-safe.

#### 18.3.0

##### Added

- Internal scroll of the dialog content.
- `mod-neutral` background variant.

##### Changed

- The dialog grid uses a subgrid and handles overflow.
- `dialogRouteFactory` handles all `Route` config options.

#### 18.2.0

##### Added

- Dialogs can be opened through routes (`dialog-routing`).

##### Fixed

- Footer rendering on Safari.

#### 18.1.4

##### Fixed

- `content` is no longer `null` when using `[luDialogConfig]` in a template-driven approach.

#### 18.1.2

##### Added

- Closing can be disabled specifically for backdrop clicks.

##### Changed

- Long dialog titles break onto several lines.
- `header` and `footer` roles removed from the dialog markup.

#### 18.1.0

##### Fixed

- Autofocus of the first input when the dialog opens.
