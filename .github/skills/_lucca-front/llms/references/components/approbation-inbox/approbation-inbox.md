# approbation-inbox

**Sommaire**

- Import
- API Reference
  - ApprobationInboxDetailMainBlockComponent (component)
  - ApprobationInboxHeaderComponent (component)
  - ApprobationInboxDetailComponent (component)
  - ApprobationInboxLinkComponent (component)
  - ApprobationInboxGroupComponent (component)
  - ApprobationInboxIconsComponent (component)
  - ApprobationInboxItemComponent (component)
  - ApprobationInboxSubtleComponent (component)
  - ApprobationInboxListComponent (component)
  - Injection tokens
- Related files
- Changelog
  - 22.1.1
  - 22.0.5
  - 22.0.0

> Inbox for approving requests: list with infinite scroll, detail header and main block.

## Import

```typescript
import { ApprobationInboxDetailMainBlockComponent, ApprobationInboxHeaderComponent, ApprobationInboxDetailComponent, ApprobationInboxLinkComponent, ApprobationInboxGroupComponent, ApprobationInboxIconsComponent, ApprobationInboxItemComponent, ApprobationInboxSubtleComponent, ApprobationInboxListComponent } from '@lucca-front/ng/approbation-inbox';
```

## API Reference

### ApprobationInboxDetailMainBlockComponent (component)

**Selector:** `lu-approbation-inbox-detail-main-block`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `label` | `label` | `string` | — | ✅ | — | Titre de la liste. Par défaut, le libellé traduit « Demandes à approuver ». [PortalContent] |

### ApprobationInboxHeaderComponent (component)

**Selector:** `lu-approbation-inbox-detail-header`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `label` | `label` | `string` | — | ✅ | — | Titre affiché dans l’en-tête du composant. Requis. |
| `delegatedBy` | `delegatedBy` | `string \| null` | `null` | — | — | Nom de la personne à l’origine de la délégation si elle a lieu. |
| `overdue` | `overdue` | `boolean` | `false` | — | `booleanAttribute` | Affiche un badge de statut « En retard » à droite du titre. Ignoré si du contenu est projeté via `approbationInboxDetail… |
| `intl` | `intl` | `unknown` | — | — | — | — |

### ApprobationInboxDetailComponent (component)

**Selector:** `lu-approbation-inbox-detail`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `insideDialog` | `insideDialog` | `unknown` | `this.dialogRef !== null` | — | `booleanAttribute` | Adapte l’affichage du composant à une utilisation dans une dialog. |

### ApprobationInboxLinkComponent (component)

**Selector:** `a[lu-approbation-inbox-list-action]`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `current` | `current` | `boolean` | `false` | — | `booleanAttribute` | — |

### ApprobationInboxGroupComponent (component)

**Selector:** `lu-approbation-inbox-list-group`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `label` | `label` | `string` | — | ✅ | — | — |

#### Models (two-way binding)

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `expanded` | `unknown` | — | — |

### ApprobationInboxIconsComponent (component)

**Selector:** `lu-approbation-inbox-list-icons`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `icons` | `icons` | `readonly ApprobationInboxIcon[]` | `[]` | — | — | — |

### ApprobationInboxItemComponent (component)

**Selector:** `lu-approbation-inbox-list-item`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `center` | `center` | `boolean` | `false` | — | `booleanAttribute` | — |

#### Models (two-way binding)

| Property | Type | Required | Notes |
|----------|------|----------|-------|
| `checked` | `unknown` | — | — |

### ApprobationInboxSubtleComponent (component)

**Selector:** `lu-approbation-inbox-list-subtle`

### ApprobationInboxListComponent (component)

**Selector:** `lu-approbation-inbox-list`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `label` | `label` | `PortalContent` | `getIntl(LU_APPROBATION_INBOX_LIST_TRANSLATIONS).label` | — | — | Titre de la liste. Par défaut, le libellé traduit « Demandes à approuver ». [PortalContent] |
| `selectable` | `selectable` | `boolean` | `false` | — | `booleanAttribute` | Active la sélection multiple |
| `detailsComponent` | `detailsComponent` | `ApprobationInboxDetailComponent` | — | ✅ | — | Référence du composant lu-approbation-inbox-detail associé, affiché dans une modale lorsqu’un élément est ouvert sous le… |
| `emptyIllustration` | `emptyIllustration` | `BubbleIllustration \| string` | `'magnifyingGlass'` | — | — | Illustration affichée lorsque la liste est vide. |
| `emptyResetButton` | `emptyResetButton` | `boolean` | `false` | — | `booleanAttribute` | Affiche un bouton de réinitialisation lorsque la liste est vide. |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `submitEvent` | `submitEvent` | `void` | — |
| `resetEvent` | `resetEvent` | `void` | — |
| `forwardEvent` | `forwardEvent` | `void` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_APPROBATION_INBOX_LIST_GROUP_TRANSLATIONS` | `unknown` | — |
| `LU_APPROBATION_INBOX_LIST_ITEM_TRANSLATIONS` | `unknown` | — |
| `LU_APPROBATION_INBOX_LIST_TRANSLATIONS` | `unknown` | — |

## Related files

- 📝 [Code & implementation](./approbation-inbox.component.md)
- 🎨 [Design guidelines](./approbation-inbox.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-structure-approbation-inbox-angular-detail--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.3`. Les versions sans changement d'API sont omises.

### 22.1.1

`ApprobationInboxHeaderComponent` :
  + `overdue` : boolean
  + `intl` : unknown

### 22.0.5

+ token `LU_APPROBATION_INBOX_LIST_GROUP_TRANSLATIONS` : unknown
+ token `LU_APPROBATION_INBOX_LIST_ITEM_TRANSLATIONS` : unknown
+ token `LU_APPROBATION_INBOX_LIST_TRANSLATIONS` : unknown

### 22.0.0

Composant introduit (`ApprobationInboxDetailMainBlockComponent`, `ApprobationInboxHeaderComponent`, `ApprobationInboxDetailComponent`, `ApprobationInboxLinkComponent`, `ApprobationInboxGroupComponent`, `ApprobationInboxIconsComponent`, `ApprobationInboxItemComponent`, `ApprobationInboxSubtleComponent`, `ApprobationInboxListComponent`).
