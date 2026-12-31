# button

**Sommaire**

- Import
- Basic Usage
- API Reference
  - ButtonComponent (component)
- Related files
- Changelog
  - 22.2.0
  - 22.0.0
  - Notes de release (ZeroHeight)

> Button or button-styled link that triggers an action (`luButton`).

## Import

```typescript
import { ButtonComponent } from '@lucca-front/ng/button';
```

## Basic Usage

```html
<button type="button" luButton
>Button</button>
```

## API Reference

### ButtonComponent (component)

**Selectors:** `button[luButton]`, `a[luButton]`, `span[luButton]`, `button[prButton]`, `a[prButton]`, `span[prButton]`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `size` | `size` | `'M' \| 'S' \| 'XS'` | — | — | — | Modifie la taille du composant. |
| `block` | `block` | `boolean` | `false` | — | `luBooleanAttribute` | Applique display: block. |
| `disabled` | `disabled` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `critical` | `critical` | `boolean` | `false` | — | `luBooleanAttribute` | [v20.2] Colore en rouge au survol et au focus une action irréversible. Avec outlined et ghost seulement. |
| `delete` | `delete` | `boolean` | `false` | — | `luBooleanAttribute` | ⚠️ **Déprécié** : use `critical` input instead [Deprecated] Remplacé par critical. |
| `disclosure` | `disclosure` | `boolean` | `false` | — | `luBooleanAttribute` | Indique la présence d’un menu. |
| `palette` | `palette` | `'success' \| 'warning' \| 'error' \| 'product' \| 'neutral' \| 'none' \| 'brand'` | `'none'` | — | — | Applique une palette de couleurs au bouton. |
| `state` | `state` | `'default' \| 'loading' \| 'error' \| 'success'` | `'default'` | — | — | Modifie l’état du bouton. |
| `luButton` | `luButton` | `'' \| 'outlined' \| 'AI' \| 'AI-invert' \| 'ghost' \| 'ghost-invert' \| 'text' \| 'text-invert'` | `''` | — | — | Modifie la hierarchie ou le style du bouton.[v20.3] AI |
| `prButton` | `prButton` | `'' \| 'outlined' \| 'AI' \| 'AI-invert' \| 'ghost' \| 'ghost-invert' \| 'text' \| 'text-invert'` | `''` | — | — | — |

## Related files

- 📝 [Code & implementation](./button.component.md)
- 🎨 [Design guidelines](./button.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-actions-button-angular-ai--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

~ `block` : boolean, boolean | `${boolean}` | '' → boolean, transform booleanAttribute → luBooleanAttribute
~ `disabled` : boolean, boolean | `${boolean}` | '' → boolean, transform booleanAttribute → luBooleanAttribute
~ `critical` : boolean, boolean | `${boolean}` | '' → boolean, transform booleanAttribute → luBooleanAttribute
~ `delete` : boolean, boolean | `${boolean}` | '' → boolean, transform booleanAttribute → luBooleanAttribute
~ `disclosure` : boolean, boolean | `${boolean}` | '' → boolean, transform booleanAttribute → luBooleanAttribute

### 22.0.0

~ `block` : boolean → boolean, boolean | `${boolean}` | ''
~ `disabled` : boolean → boolean, boolean | `${boolean}` | ''
~ `critical` : boolean → boolean, boolean | `${boolean}` | ''
~ `delete` : boolean → boolean, boolean | `${boolean}` | ''
~ `disclosure` : boolean → boolean, boolean | `${boolean}` | ''
~ `palette` : 'success' | 'warning' | 'error' | 'product' | 'neutral' | 'none' | 'primary' | 'grey' | 'brand' → 'success' | 'warning' | 'error' | 'product' | 'neutral' | 'none' | 'brand'

### Notes de release (ZeroHeight)

#### 22.2.0

##### Changed

- Boolean inputs accept `undefined`, read as `false`.
- The `AI` gradient uses the `grape` palette instead of `orchid`.

#### 22.1.3

##### Fixed

- Hover styles only apply on devices that support hover, so a tapped button no longer stays in its hover state.

#### 22.0.6

##### Fixed

- `AI` buttons in success state now hide their label and icon, and only show the check mark.

#### 22.0.0

##### Fixed

- Success checkmark is now centered on the `S` and `XS` sizes.
- Icon of a loading button is no longer visible through the loader.

#### 21.3.1

##### Added

- `disabled` input.

##### Changed

- A button in the `loading` state is now disabled automatically.

#### 21.2.0

##### Added

- `BUTTON_SIZE`, `BUTTON_STATE`, and `BUTTON_TYPE` TypeScript constants are now publicly exported.

##### Fixed

- `AI` button loading animation now renders correctly.
- `disclosure` chevron rotation corrected when `[aria-expanded="true"]`.

#### 20.3.0

##### Added

- `AI` button style (`luButton="AI"`) for AI-related actions, including the `AI-invert` variant for dark backgrounds.
- Support for a dedicated `mod-AI` icon-only variant.

#### 20.2.0

##### Added

- `critical` input to flag actions with significant or irreversible consequences (hover/focus only). Only compatible with `outlined` and `ghost` styles. For buttons that must always appear in red, keep using `palette="critical"`.
- `state` input (`loading`, `error`, `success`) to reflect asynchronous action feedback. The `error` state triggers a shake animation.
- `mod-iconOnLeft` and `mod-iconOnRight` CSS classes are now applied automatically based on icon position inside the button.

##### Deprecated

- `delete` input — use `critical` instead.
- `.button.mod-text` class — use `luButton="ghost"`.
- `.button.mod-delete` class — use the `critical` input.
- `.button.loading` class — use `state="loading"`.

#### 20.1.0

##### Added

- `ghost-invert` and `text-invert` button types for use on dark backgrounds.

#### 19.3.0

##### Added

- `disclosure` input to display a rotating chevron indicating an attached menu (`[aria-expanded]` driven).

#### 19.1.0

##### Removed

- Deprecated `.button.mod-icon` combination (deprecated since `17.2.0`). Use `mod-onlyIcon` with `lu-icon` instead.

#### 18.1.0

##### Added

- `delete` input to mark a button as destructive (applies `mod-delete`).

##### Changed

- `<button>` elements without an explicit `type` attribute now automatically receive `type="button"` to prevent accidental form submissions.

#### 17.2.0

##### Deprecated

- `.button.mod-icon` CSS class combination in favour of `mod-onlyIcon`.
