# userpopover

**Sommaire**

- Import
- API Reference
  - LuUserPopoverComponent (component)
  - LuUserPopoverDirective (directive)
  - Providers
  - Injection tokens
- Related files
- Changelog
  - 22.2.0
  - 22.1.0
  - 22.0.0
  - Notes de release (ZeroHeight)

> Popover with a user's details, on hover of their name (`luUserPopover`).

## Import

```typescript
import { LuUserPopoverComponent, LuUserPopoverDirective } from '@lucca-front/ng/user-popover';
```

## API Reference

### LuUserPopoverComponent (component)

**Selector:** `lu-user-popover-content`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |

### LuUserPopoverDirective (directive)

**Selector:** `[luUserPopover]`

**exportAs:** `LuUserPopoverDirective`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `luPopover2` | `luPopover2` | `TemplateRef<unknown> \| Type<unknown>` | — | — | — | — |
| `luPopoverPosition` | `luPopoverPosition` | `PopoverPosition \| null` | `null` | — | — | — |
| `luPopoverMaxBlockSize` | `luPopoverMaxBlockSize` | `string \| null` | `null` | — | — | — |
| `luPopoverMaxInlineSize` | `luPopoverMaxInlineSize` | `string \| null` | `null` | — | — | — |
| `overlayScrollStrategy` | `overlayScrollStrategy` | `'reposition' \| 'block' \| 'close'` | `'reposition'` | — | — | — |
| `luPopoverDisabledInput` | `luPopoverDisabled` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `customPositionsInput` | `customPositions` | `ConnectionPositionPair[] \| null` | `null` | — | — | — |
| `luPopoverNoCloseButtonInput` | `luPopoverNoCloseButton` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `luPopoverAnchor` | `luPopoverAnchor` | `FlexibleConnectedPositionStrategyOrigin` | `this.elementRef` | — | — | — |
| `luPopoverBackdrop` | `luPopoverBackdrop` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `luPopoverIgnoredOutsidePointerTargets` | `luPopoverIgnoredOutsidePointerTargets` | `HTMLElement \| HTMLElement[] \| null` | `null` | — | — | — |
| `luPopoverOpenDelay` | `luPopoverOpenDelay` | `number` | `300` | — | `luNumberAttribute` | Délai d’ouverture de la popover (en ms). |
| `luPopoverCloseDelay` | `luPopoverCloseDelay` | `number` | `100` | — | `luNumberAttribute` | Délai de fermeture de la popover (en ms). |
| `luUserPopover` | `luUserPopover` | `ILuUser` | — | ✅ | — | Utilisateur dont la fiche est affichée au survol ou au focus. |
| `luUserPopoverDisabled` | `luUserPopoverDisabled` | `boolean` | `false` | — | — | Désactive l’ouverture de la popover. |
| `luUserPopoverCustomContent` | `luUserPopoverCustomContent` | `TemplateRef<LuUserPopoverCustomContentContext> \| null` | `null` | — | — | Ajoute un contenu personnalisé en bas de la popover. Le collaborateur est disponible avec `let-user`. |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `luPopoverClosed` | `luPopoverClosed` | `void` | — |
| `luPopoverOpened` | `luPopoverOpened` | `void` | — |

#### Models (two-way binding)

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `luPopoverTrigger` | `'click' \| 'click+hover' \| 'hover+focus'` | — | — |

### Providers

| Fonction | Signature | Description |
|----------|-----------|-------------|
| `provideLuUserPopover` | `()` | ⚠️ **Déprécié** : no longer needed as user popover uses `luPopover2`  |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_POPUP_EMPLOYEE_TRANSLATIONS` | `unknown` | — |
| `LU_USER_POPOVER_USER` | `Signal<ILuUser>` | — |
| `LU_USER_POPOVER_CUSTOM_CONTENT` | `Signal<TemplateRef<LuUserPopoverCustomContentContext> \| null>` | — |

## Related files

- 📝 [Code & implementation](./userpopover.component.md)
- 🎨 [Design guidelines](./userpopover.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-users-userpopover-angular--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

`LuUserPopoverDirective` :
  + `luUserPopoverCustomContent` : TemplateRef<LuUserPopoverCustomContentContext> | null
+ token `LU_USER_POPOVER_CUSTOM_CONTENT` : Signal<TemplateRef<LuUserPopoverCustomContentContext> | null>

### 22.1.0

`LuUserPopoverDirective` :
  + `luPopoverBackdrop` : boolean
- token `USER_POPOVER_IS_ACTIVATED` retiré

### 22.0.0

`LuUserPopoverDirective` :
  + `luPopoverIgnoredOutsidePointerTargets` : HTMLElement | HTMLElement[] | null
  ~ `luPopoverDisabled` : transform booleanAttribute → luBooleanAttribute
  ~ `customPositions` : unknown → ConnectionPositionPair[] | null, défaut ∅ → null
  ~ `luPopoverNoCloseButton` : transform booleanAttribute → luBooleanAttribute
  ~ `luPopoverOpenDelay` : transform ∅ → luNumberAttribute
  ~ `luPopoverCloseDelay` : transform ∅ → luNumberAttribute
  ~ `luUserPopoverDisabled` : défaut ∅ → false

### Notes de release (ZeroHeight)

#### 22.2.0

##### Added

- `luUserPopoverCustomContent` input: a template displayed at the bottom of the popover, which receives the user as its implicit context.

##### Fixed

- Work location and absence details no longer have a double space before the dash, and the work location line has more space above it.

#### 22.1.3

##### Fixed

- Users without a name display an avatar placeholder.

#### 22.1.0

##### Added

- The loading skeleton widths are drawn from the `LU_RANDOM` injection token (`@lucca-front/ng/core`).

##### Changed

- The user name and the work location links now open in a new tab, as external links (`luLink`).

##### Removed

- `USER_POPOVER_IS_ACTIVATED` token, deprecated since 21.1.2.

#### 21.3.0

##### Changed

- Loading state of the popover now uses `lu-skeleton-user-popover`.

#### 21.1.2

##### Deprecated

- `USER_POPOVER_IS_ACTIVATED` token — the popover is now always activated.
- `provideLuUserPopover()` — no longer needed, the popover relies on `luPopover2`.

#### 21.1.0

##### Changed

- `intl` input now accepts partial overrides that are merged with the default translations.

##### Fixed

- Explicit type on the `luUserPopover` signal input.

#### 20.3.0

##### Added

- Skeleton displayed while the user data is loading.

#### 20.1.1

##### Added

- Keyboard navigation inside the popover content.

#### 20.1.0

##### Added

- `[luUserPopover]` directive and `lu-user-popover-content` component, with the `luUserPopover` and `intl` inputs, plus the `LU_USER_POPOVER_USER` and `USER_POPOVER_IS_ACTIVATED` injection tokens.
- Loader displayed while the user is being fetched.

##### Changed

- The popover is now hosted by the `popover2` directives.

#### 18.1.0

##### Changed

- Dates are displayed with the short format instead of the long one.
- Avatar size variants updated.
