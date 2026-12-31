# icons

**Sommaire**

- Import
- API Reference
  - IconComponent (component)
- Type definitions
- Related files
- Changelog
  - 22.2.0
  - 22.0.0
  - Notes de release (ZeroHeight)

> Interface icon (`lu-icon`), from the Lucca icon font.

## Import

```typescript
import { IconComponent } from '@lucca-front/ng/icon';
```

## API Reference

### IconComponent (component)

**Selectors:** `lu-icon`, `pr-icon`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `icon` | `icon` | `LuccaIcon` | — | ✅ | — | Modifie le glyphe de l’icône. |
| `alt` | `alt` | `string` | — | — | — | Information restituée par le lecteur d’écran. |
| `size` | `size` | `'XXS' \| 'XS' \| 'S' \| 'M' \| 'L' \| 'XL' \| 'XXL'` | — | — | — | Modifie la taille de l'icône. |
| `color` | `color` | `'product' \| 'error' \| 'warning' \| 'success' \| 'light' \| 'placeholder' \| 'inherit'` | `'inherit'` | — | — | Modifie la couleur de l’icône. |
| `AI` | `AI` | `boolean` | `false` | — | `luBooleanAttribute` | [v20.3] Applique les couleurs IA. |

## Type definitions

- [`LuccaIcon`](../../types/LuccaIcon.md) — 601 available values

## Related files

- 📝 [Code & implementation](./icons.component.md)
- 🎨 [Design guidelines](./icons.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-texts-icons-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

~ `AI` : boolean, boolean | `${boolean}` | '' → boolean, transform booleanAttribute → luBooleanAttribute

### 22.0.0

~ `color` : 'primary' | 'secondary' | 'product' | 'error' | 'warning' | 'success' | 'light' | 'placeholder' | 'inherit' → 'product' | 'error' | 'warning' | 'success' | 'light' | 'placeholder' | 'inherit'
~ `AI` : boolean → boolean, boolean | `${boolean}` | ''

### Notes de release (ZeroHeight)

#### 22.2.0

##### Changed

- `AI` input accepts `undefined`, read as `false`.

#### 22.1.3

##### Added

- `listTree` icon.

##### Fixed

- Icons no longer disappear in browsers without alternative text support for generated content.

#### 22.0.6

##### Added

- `arrowDelete`, `arrowEnter`, `arrowLineRight`, `arrowPageDown`, `arrowPageUp`, `arrowShift`, `keyboardCommand` and `keyboardOption` icons.

#### 22.0.4

##### Fixed

- Component styles now also apply to the `pr-icon` selector.

#### 22.0.1

##### Added

- `chartTree` and `capCrownFilled` icons.

#### 22.0.0

##### Removed

- `primary` and `secondary` values of the `color` input — use `product` instead.

#### 21.4.1

##### Added

- `arrowUndo`, `arrowRedo` and `signShieldCancel` icons.

#### 21.3.1

##### Added

- `window`, `windowAside`, `windowCornerBottom`, `windowCornerTop` and `windowAsideLarge` icons.

#### 21.2.2

##### Added

- `moneyIban`, `signDecimal`, and `signTag` icons.

#### 21.1.4

##### Added

- `bubbleSpeechStrikethrough`, `deviceTablet`, and `signRating` icons.

#### 21.1.3

##### Added

- `listMultipleChoices` and `signSimpleChoice` icons.

#### 21.0.3

##### Added

- `files`, `mathsNotEqual`, and `peopleHouse` icons.

#### 20.3.0

##### Added

- `AI` input to apply the AI visual treatment (`mod-AI` CSS class) to an icon.

#### 20.2.1

##### Added

- `arrowOppositeHorizontal`, `arrowOppositeLeftRight`, `arrowOppositeRightLeft`, `arrowOppositeTopBottom`, and `bubbleStars` icons.

##### Changed

- `peopleFolder` icon updated visually.

#### 20.1.3

##### Added

- `peopleFolder` icon.

#### 20.1.2

##### Added

- `mapTripStep`, `officeMicrophone`, and `playerRecording` icons.

#### 20.1.0

##### Added

- `moneyPaymentCards` icon.

#### 19.3.4

##### Added

- `signCheckbox`, `transportCarElectric`, `transportMotocycle`, `transportMotocycleElectric`, `transportScooter`, and `transportScooterElectric` icons.

#### 19.3.1

##### Added

- `appWidget` and `cornersFocus` icons.

#### 19.3.0

##### Added

- `peopleAccessibility` icon.

##### Changed

- Icon display changed from `inline-flex` to `inline-block`.

#### 19.2.6

##### Added

- `officePenStar` icon.

#### 19.2.5

##### Added

- `peopleEdit` and `signAt` icons.

#### 19.2.0

##### Added

- `emojiSmile` and `soundMegaphone` icons.

#### 19.1.6

##### Added

- `mapPlan` and `officeFirstAid` icons.

#### 19.1.5

##### Added

- `peopleAdd`, `peopleArrowUp`, and `peopleGroup` icons.

#### 18.2.4

##### Added

- `signWebhook` icon.

#### 18.2.0

##### Added

- `arrowLineBottom`, `arrowLineTop`, and `medicalDoctor` icons.

#### 18.1.3

##### Added

- `--icon-fontFamily` CSS custom property to override the icon font family.

#### 18.1.2

##### Added

- `arrowCenterReduce`, `arrowCornerExpand`, `filePlus`, `foodCutlery`, `moneyBankImport`, `moneyCheck`, `signShieldError`, `signShieldSuccess`, `signShieldWarning`, and `weatherStars` icons.

#### 18.1.1

##### Added

- `arrowCurvedDownRight`, `moneyCardCheck`, and `signTranslation` icons.
