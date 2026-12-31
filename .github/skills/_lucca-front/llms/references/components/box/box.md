# box

**Sommaire**

- Import
- Basic Usage
- API Reference
  - BoxDisclosureComponent (component)
  - BoxComponent (component)
  - Injection tokens
- Type definitions
- Related files
- Changelog
  - 22.2.0
  - 22.0.5
  - 22.0.0
  - Notes de release (ZeroHeight)

> Container that groups content on a background: dismissible or with an arrow up to 22.1; from 22.2, with a heading, themes and an illustration, and collapsible as `lu-box-disclosure`.

## Import

```typescript
import { BoxDisclosureComponent, BoxComponent } from '@lucca-front/ng/box';
```

## Basic Usage

```html
<lu-box heading="Title" subheading="Subheading" headingLevel="3">Custom content</lu-box>
```

## API Reference

### BoxDisclosureComponent (component)

**Selector:** `lu-box-disclosure`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `theme` | `theme` | `'white' \| 'neutral' \| 'sunken' \| 'fancyWhite' \| 'fancyLight' \| 'fancyDark'` | `'white'` | — | — | Couleur de fond de la box. Les thèmes fancy* mettent la box en avant. |
| `heading` | `heading` | `PortalContent` | — | ✅ | — | Titre de la box. [PortalContent] |
| `subheading` | `subheading` | `PortalContent` | — | — | — | Sous-titre affiché sous le titre. [PortalContent] |
| `metadata` | `metadata` | `string[] \| PortalContent` | — | — | — | Infos courtes avant le chevron, panneau replié. Un template ne doit contenir aucun élément interactif. [PortalContent] |

#### Models (two-way binding)

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `open` | `unknown` | — | — |

### BoxComponent (component)

**Selector:** `lu-box`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `theme` | `theme` | `'white' \| 'neutral' \| 'sunken' \| 'fancyWhite' \| 'fancyLight' \| 'fancyDark'` | `'white'` | — | — | Couleur de fond de la box. Les thèmes fancy* mettent la box en avant. |
| `size` | `size` | `'M' \| 'S'` | `'M'` | — | — | Taille de la box. La taille S réduit le titre, le sous-titre et l’illustration. |
| `heading` | `heading` | `PortalContent` | — | — | — | Titre de la box. [PortalContent] |
| `subheading` | `subheading` | `PortalContent` | — | — | — | Sous-titre affiché sous le titre. [PortalContent] |
| `bubbleIcon` | `bubbleIcon` | `LuccaIcon` | — | — | — | Icône décorative dans une bulle avant le titre. Pour un autre contenu, projeter un élément boxHeaderStartSlot. |
| `headingLevel` | `headingLevel` | `number` | `3` | — | `luNumberAttribute` | Niveau sémantique du titre. Vaut 3 par défaut : à changer si le titre de la box n’est pas un h3 dans la page. |
| `bubble` | `bubble` | `OrnamentBubble \| number` | `undefined` | — | `luOptionalNumberAttribute` | Bulle décorative affichée à droite. Disponible uniquement sur les thèmes fancy*. |
| `illustration` | `illustration` | `OrnamentIllustration \| string` | — | — | — | Illustration affichée à droite, ou URL d’une image. Seulement sur les thèmes fancy*. |
| `neutral` | `neutral` | `boolean` | `false` | — | `luBooleanAttribute` | ⚠️ **Déprécié** : use `theme="neutral"` instead Applique un fond gris. |
| `toggle` | `toggle` | `boolean` | `false` | — | `luBooleanAttribute` | ⚠️ **Déprécié** : the box is not interactive anymore  |
| `killable` | `killable` | `boolean` | `false` | — | `luBooleanAttribute` | ⚠️ **Déprécié** : the box is not interactive anymore  |
| `withArrow` | `withArrow` | `boolean` | `false` | — | `luBooleanAttribute` | ⚠️ **Déprécié** : the box doesn't point to another element anymore  |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `killed` | `killed` | `void` | ⚠️ **Déprécié** : the box is not interactive anymore |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_BOX_TRANSLATIONS` | `unknown` | — |

## Type definitions

- [`LuccaIcon`](../../types/LuccaIcon.md) — 601 available values

## Related files

- 📝 [Code & implementation](./box.component.md)
- 🎨 [Design guidelines](./box.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-structure-box-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

+ component `BoxDisclosureComponent` (lu-box-disclosure)
`BoxComponent` :
  + `theme` : 'white' | 'neutral' | 'sunken' | 'fancyWhite' | 'fancyLight' | 'fancyDark'
  + `size` : 'M' | 'S'
  + `heading` : PortalContent
  + `subheading` : PortalContent
  + `bubbleIcon` : LuccaIcon
  + `headingLevel` : number
  + `bubble` : OrnamentBubble | number
  + `illustration` : OrnamentIllustration | string
  ~ `neutral` : devient déprécié (use `theme="neutral"` instead)
  ~ `toggle` : devient déprécié (the box is not interactive anymore)
  ~ `killable` : devient déprécié (the box is not interactive anymore)
  ~ `withArrow` : devient déprécié (the box doesn't point to another element anymore)
  ~ (output) `killed` : devient déprécié (the box is not interactive anymore)

### 22.0.5

+ token `LU_BOX_TRANSLATIONS` : unknown

### 22.0.0

~ `toggle` : transform booleanAttribute → luBooleanAttribute
~ `neutral` : transform booleanAttribute → luBooleanAttribute
~ `killable` : transform booleanAttribute → luBooleanAttribute
~ `withArrow` : transform booleanAttribute → luBooleanAttribute

### Notes de release (ZeroHeight)

#### 22.2.0

##### Added

- `theme` input (`white`, `neutral`, `sunken`, `fancyWhite`, `fancyLight`, `fancyDark`) and `size` input (`M`, `S`).
- `heading`, `subheading`, `bubbleIcon` and `headingLevel` inputs to display a title area.
- `bubble` and `illustration` inputs to display ornaments on the `fancy*` themes.
- `lu-box-disclosure`: new component that folds the box content under a clickable title area.

##### Deprecated

- `neutral` input — use `theme="neutral"` instead.
- `toggle`, `killable` and `withArrow` inputs and `killed` output, without replacement: the box is no longer interactive.
- `--components-box-background` CSS variable — use `--components-box-backgroundColor` instead.

#### 22.0.0

##### Removed

- `mod-grey` variant — use `mod-neutral` instead.

#### 21.3.1

##### Added

- `intl` input to override the component's translations, used for the close button's alternative text (previously hardcoded to `Close`).

#### 21.1.1

##### Added

- `killed` output, emitted when the close button of a `killable` box is clicked.

#### 21.0.1

##### Added

- `withArrow` input to display the box with an arrow (`mod-withArrow`).

#### 20.2.2

##### Fixed

- `border-radius` no longer overflows the box content.

#### 20.1.0

##### Added

- `lu-box` component (`box`) with the `toggle`, `neutral` and `killable` inputs.

##### Changed

- The box no longer applies a bottom margin — spacing is now up to the parent layout.
