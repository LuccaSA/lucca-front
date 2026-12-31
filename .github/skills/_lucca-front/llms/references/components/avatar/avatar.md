# avatar

**Sommaire**

- Import
- Basic Usage
- API Reference
  - LuUserPictureComponent (component)
  - Modules dépréciés
- Related files
- Changelog
  - 22.1.1
  - 22.0.0
  - Notes de release (ZeroHeight)

> User picture or initials (`lu-user-picture`), alone or in a group.

## Import

```typescript
import { LuUserPictureComponent } from '@lucca-front/ng/user';
```

## Basic Usage

```html
<button class="userPopover_trigger" type="button" [luUserPopover]="user"> <lu-user-picture [user]="user" [displayFormat]="displayFormat" data-testid="lu-user-picture" />
</button>
```

## API Reference

### LuUserPictureComponent (component)

**Selector:** `lu-user-picture`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `displayFormat` | `displayFormat` | `LuDisplayInitials` | `displayPictureFormatRecord[inject(LU_DEFAULT_DISPLAY_POLICY)]` | — | — | Format d’affichage des initiales. F pour prénom (firstname) L pour nom (lastname). |
| `user` | `user` | `LuUserPictureUserInput` | — | — | — | [Story] Affiche la photo de l’utilisateur ou ses initiales. |
| `AI` | `AI` | `boolean` | `false` | — | `luBooleanAttribute` | Avatar utilisé pour une réponse faite par IA. |
| `placeholder` | `placeholder` | `boolean` | `false` | — | `luBooleanAttribute` | Applique un placeholder d’avatar. |
| `softRounded` | `softRounded` | `boolean` | `false` | — | `luBooleanAttribute` | Applique des coins légèrement arrondis à la place de la forme circulaire. |
| `size` | `size` | `'XS' \| 'S' \| 'M' \| 'L' \| 'XL' \| 'XXL' \| 'XXXL'` | `'M'` | — | — | Taille de l'avatar. |
| `withAlt` | `withAlt` | `boolean` | `false` | — | `luBooleanAttribute` | Restitue le nom de l’utilisateur aux lecteurs d’écran, quand il n’est pas affiché à côté. |
| `imageLoadingAttribute` | `imageLoadingAttribute` | `HTMLImageElement['loading']` | `'lazy'` | — | — | Valeur de l’attribut `loading` de l’image. |

### Modules dépréciés

- ⚠️ `LuUserPictureModule` — use `LuUserPictureComponent` instead
- ⚠️ `LuUserModule` — use `LuUserDisplayPipe, LuUserPictureComponent, LuUserTileComponent` instead

## Related files

- 📝 [Code & implementation](./avatar.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-users-avatar-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.1.1

+ `withAlt` : boolean

### 22.0.0

~ `AI` : transform booleanAttribute → luBooleanAttribute
~ `placeholder` : transform booleanAttribute → luBooleanAttribute
~ `softRounded` : transform booleanAttribute → luBooleanAttribute

### Notes de release (ZeroHeight)

#### 22.2.0

##### Changed

- Initials are neutral 800 on shade 200 of a decorative palette picked from the user's name, to meet the 4.5:1 contrast ratio.

##### Deprecated

- Inline background color on `.avatar-picture` — use a `palette-*` class instead.

##### Removed

- `.lu-user-picture` class, deprecated since 18.2.0 — use `.avatar` instead.

#### 22.1.1

##### Fixed

- Decorative initials are hidden from assistive technologies.

#### 21.3.0

##### Added

- `placeholder` input to render an empty picture, and `softRounded` input for a squared picture with rounded corners.
- `USER_PICTURE_SIZE` constant and `UserPictureSize` type are now publicly exported and used to type the `size` input.

#### 21.1.4

##### Fixed

- The picture falls back to `pictureHref` when loading `picture.href` fails.

#### 20.3.0

##### Added

- `AI` input to render the picture with the AI styling.

#### 19.0.0

##### Deprecated

- `LuUserPictureModule` — import the standalone `LuUserPictureComponent` instead.

#### 18.2.0

##### Changed

- Avatar styles moved to the SCSS package.

#### 18.1.1

##### Added

- `LU_DEFAULT_DISPLAY_POLICY` is taken into account to compute the initials.
