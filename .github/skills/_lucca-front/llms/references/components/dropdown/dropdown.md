# dropdown

**Sommaire**

- Import
- API Reference
  - DropdownActionComponent (component)
  - DropdownDividerComponent (component)
  - DropdownGroupComponent (component)
  - DropdownItemComponent (component)
  - DropdownMenuComponent (component)
  - LuDropdownItemDirective (directive)
  - LuDropdownPanelComponent (component)
  - LuDropdownTriggerDirective (directive)
  - Modules dépréciés
- Related files
- Changelog
  - 22.1.4
  - 22.1.2
  - 22.0.0
  - Notes de release (ZeroHeight)

> Menu of actions opened from a button (`lu-dropdown-menu`).

## Import

```typescript
import { DropdownActionComponent, DropdownDividerComponent, DropdownGroupComponent, DropdownItemComponent, DropdownMenuComponent, LuDropdownItemDirective, LuDropdownPanelComponent, LuDropdownTriggerDirective } from '@lucca-front/ng/dropdown';
```

## API Reference

### DropdownActionComponent (component)

**Selector:** `[lu-dropdown-action]`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `disabled` | `disabled` | `boolean` | `false` | — | `luBooleanAttribute` | Désactive l’action, qui ne ferme plus le dropdown. Utilisé dans le template de la story. |
| `critical` | `critical` | `boolean` | `false` | — | `luBooleanAttribute` | Applique un style critique à l’action (ex. suppression). Utilisé dans le template de la story. |

### DropdownDividerComponent (component)

**Selector:** `lu-dropdown-divider`

### DropdownGroupComponent (component)

**Selector:** `lu-dropdown-group`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `label` | `label` | `string \| null` | `null` | — | — | Libellé du groupe d’actions. Utilisé dans le template de la story. |

### DropdownItemComponent (component)

**Selector:** `lu-dropdown-item`

### DropdownMenuComponent (component)

**Selector:** `lu-dropdown-menu`

### LuDropdownItemDirective (directive)

**Selector:** `[luDropdownItem]`

**exportAs:** `LuDropdownItem`

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `onSelectOutput` | `onSelectOutput` | `void` | — |

### LuDropdownPanelComponent (component)

**Selector:** `lu-dropdown`

> ⚠️ **Déprécié** : since 20.3.0; use DropdownMenuComponent.

**exportAs:** `LuDropdownPanel`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `inputPanelClasses` | `panel-classes` | `string` | — | — | — | — |
| `inputContentClasses` | `content-classes` | `string` | — | — | — | — |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `close` | `close` | `void` | — |
| `open` | `open` | `void` | — |
| `hovered` | `hovered` | `boolean` | — |

### LuDropdownTriggerDirective (directive)

**Selector:** `[luDropdown]`

**exportAs:** `LuDropdownTrigger`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `inputPanel` | `luDropdown` | `TemplateRef<unknown> \| Type<unknown> \| ALuPopoverPanel` | `undefined` | — | — | — |
| `alignmentInput` | `luDropdownAlignment` | `LuPopoverAlignment` | `'right'` | — | — | ⚠️ **Déprécié** : prefer using customPositions instead  |

### Modules dépréciés

- ⚠️ `LuDropdownModule` — use `LuDropdownTriggerDirective, LuDropdownPanelComponent, LuDropdownItemDirective` instead
- ⚠️ `LuDropdownItemModule` — use `LuDropdownItemDirective` instead
- ⚠️ `LuDropdownPanelModule` — use `LuDropdownPanelComponent` instead
- ⚠️ `LuDropdownTriggerModule` — use `LuDropdownTriggerDirective` instead

## Related files

- 📝 [Code & implementation](./dropdown.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-overlays-dropdown-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.1.4

`LuDropdownTriggerDirective` :
  + `luDropdownAlignment` : LuPopoverAlignment

### 22.1.2

`LuDropdownPanelComponent` :
  ~ `LuDropdownPanelComponent` devient déprécié (since 20.3.0; use DropdownMenuComponent.)

### 22.0.0

`DropdownActionComponent` :
  ~ `disabled` : transform booleanAttribute → luBooleanAttribute
  ~ `critical` : transform booleanAttribute → luBooleanAttribute
`LuDropdownItemDirective` :
  + (output) `onSelectOutput` : void
  - (output) `onSelect`
`LuDropdownTriggerDirective` :
  ~ `luDropdown` : défaut ∅ → undefined

### Notes de release (ZeroHeight)

#### 22.2.0

##### Changed

- On devices that can hover, the keyboard shortcuts of the options are revealed on hover and focus.

#### 22.1.4

##### Fixed

- `customPositions` are no longer overwritten by the default positions.
- `luDropdownAlignment` can be bound again (still deprecated, use `customPositions` instead): `left` and `top` now apply the alignment they ask for.
- A dialog opened from a dropdown item keeps the focus instead of losing it to the dropdown trigger.

#### 22.1.0

##### Added

- Keyboard shortcuts (`.kbdWrapper` / `.kbd`) can be displayed in dropdown actions: they are aligned to the end and animated on hover and focus.

#### 22.0.3

##### Fixed

- Clicking a disabled action no longer closes the panel.

#### 21.2.0

##### Fixed

- Legacy positions of `luDropdownTrigger` are now recomputed when the popover position changes.

#### 21.1.4

##### Fixed

- Disabled `lu-dropdown-action` now carries the `disabled` attribute.

#### 21.0.4

##### Changed

- `disabled` now takes priority over `critical` on a dropdown item.

##### Fixed

- Opening position of the dropdown panel when the trigger is close to the viewport edge.

#### 21.0.0

##### Deprecated

- `LuDropdownModule` — import the standalone `LuDropdownTriggerDirective`, `LuDropdownPanelComponent` and `LuDropdownItemDirective` instead.

#### 20.3.2

##### Added

- `critical` input on the dropdown items, for destructive actions.

##### Fixed

- Color of the critical items.

#### 20.3.1

##### Fixed

- The panel closes when an item is clicked.
- SCSS import of the component.
- Close management of the legacy `lu-dropdown`.

#### 20.3.0

##### Added

- Reworked dropdown: `[luDropdown]` trigger directive with the `lu-dropdown-menu`, `lu-dropdown-item`, `lu-dropdown-group` and `lu-dropdown-divider` components, plus the `[luDropdownItem]` directive.

#### 19.3.0

##### Changed

- Dropdown UI updated.

#### 19.2.0

##### Added

- `dropdown` SCSS component, usable without Angular.
