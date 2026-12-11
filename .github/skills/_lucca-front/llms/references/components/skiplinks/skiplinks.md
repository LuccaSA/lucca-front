# skiplinks

> Skip links to jump to the main sections of the page from the keyboard.

## Import

```typescript
import { SkipLinkDirective, LuSkipLinksComponent } from '@lucca-front/ng/a11y';
```

## Basic Usage

```html
<lu-skip-links /> <lu-app-layout> <ng-container appLayoutBanner> <div id="lucca-banner-solutions-container" tabindex="-1"> <a href="#">banner</a> </div> </ng-container> <ng-container appLayoutNavSide> <div id="navSide" tabindex="-1"> <a href="#">navside</a> <a href="#">navside</a> <a href="#">navside</a> <a href="#">navside</a> <a href="#">navside</a> </div> </ng-container> <lu-main-layout> <lu-main-layout-block> <lu-container> <div class="fakeContent"><a href="#">content</a></div> </lu-container> </lu-main-layout-block> <lu-main-layout-block> <lu-container> <div class="fakeContent"><a href="#">content</a></div> </lu-container> </lu-main-layout-block> <lu-main-layout-block> <lu-container> <div class="fakeContent"><a href="#">content</a></div> </lu-container> </lu-main-layout-block> <lu-main-layout-block> <lu-container> <div luSkipLinkTarget luSkipLinkLabel="Go to custom skip link target" class="fakeContent"><a href="#">custom skip link target</a></div> </lu-container> </lu-main-layout-block> <lu-main-layout-block> <lu-container> <div class="fakeContent"><a href="#">content</a></div> </lu-container> </lu-main-layout-block> </lu-main-layout> </lu-app-layout>
```

## API Reference

### SkipLinkDirective (directive)

**Selector:** `[luSkipLinkTarget]`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `luSkipLinkLabel` | `luSkipLinkLabel` | `string` | — | ✅ | — | Libellé du lien d’évitement affiché dans `lu-skip-links`. |
| `luSkipLinkTarget` | `luSkipLinkTarget` | `string` | `''` | — | — | Id de l’élément cible. Vide par défaut : l’id existant de l’élément est utilisé, ou un id est généré s’il n’en a pas. Un… |

### LuSkipLinksComponent (component)

**Selector:** `lu-skip-links`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_SKIP_LINKS_TRANSLATIONS` | `LuTranslation<ILuSkipLinksLabel>` | — |

### Services

#### SkipLinksService

- `register(link: LuSkipLink)`
- `unregister(link: LuSkipLink)`

## Related files

- 📝 [Code & implementation](./skiplinks.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-navigation-skiplinks-angular-basic--docs)

## Changelog

_Aucun changement d'API entre v21.4.4 et v22.1.4._

### Notes de release (ZeroHeight)

#### 21.3.0

##### Added

- `[luSkipLinkTarget]` directive with the `luSkipLinkTarget` and `luSkipLinkLabel` inputs, to append skip links to the ones already declared on the component.

#### 18.2.0

##### Changed

- Translations are now managed in Lokalise.
