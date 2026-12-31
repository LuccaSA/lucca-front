# sortable-list

> List whose items can be reordered by drag and drop.

## Import

```typescript
import { SortableListItemComponent, SortableListComponent } from '@lucca-front/ng/sortable-list';
```

## Basic Usage

```html
<lu-sortable-list> <lu-sortable-list-item label="Label" helperMessage="Helper message" (delete)="delete()" /> <lu-sortable-list-item label="Label" helperMessage="Helper message" (delete)="delete()" /> <lu-sortable-list-item label="Label" helperMessage="Helper message" (delete)="delete()" />
</lu-sortable-list>
```

## API Reference

### SortableListItemComponent (component)

**Selector:** `lu-sortable-list-item`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `label` | `label` | `PortalContent` | — | ✅ | — | Modifie le texte principal d’un élément de liste. [PortalContent] |
| `helperMessage` | `helperMessage` | `string` | — | — | — | Ajoute un texte secondaire à l’élément de liste. |
| `clickable` | `clickable` | `boolean` | `false` | — | `luBooleanAttribute` | Rend les lignes cliquables. |
| `unclearable` | `unclearable` | `boolean` | `false` | — | `luBooleanAttribute` | Masque la croix de suppression. |
| `drag` | `drag` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche la poignée de déplacement de l’élément de liste. À combiner avec la directive `cdkDrag`. |
| `small` | `small` | `boolean` | `false` | — | `luBooleanAttribute` | Réduit l’élément. Posé sur chaque `lu-sortable-list-item`, il vaut aussi pour l’aperçu pendant le déplacement. |

#### Outputs

| Property | Binding name | Type | Notes |
|----------|-------------|------|-------|
| `delete` | `delete` | `void` | — |

### SortableListComponent (component)

**Selector:** `lu-sortable-list`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `small` | `small` | `boolean` | `false` | — | `luBooleanAttribute` | Réduit la taille de tous les éléments de la liste. L’input `small` de `lu-sortable-list-item` vise un seul élément. |

## Related files

- 📝 [Code & implementation](./sortable-list.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-listings-sortable-list-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.0.0

`SortableListItemComponent` :
  ~ `clickable` : transform booleanAttribute → luBooleanAttribute
  ~ `unclearable` : transform booleanAttribute → luBooleanAttribute
  ~ `drag` : transform booleanAttribute → luBooleanAttribute
  ~ `small` : transform booleanAttribute → luBooleanAttribute
`SortableListComponent` :
  ~ `small` : transform booleanAttribute → luBooleanAttribute

### Notes de release (ZeroHeight)

#### 22.2.0

##### Added

- In a `luReorder` list, items display a `lu-reorder-handle`, which also moves them with the keyboard or a menu.

#### 21.3.1

##### Changed

- `label` the `lu-sortable-list-item` input now accepts a `PortalContent` instead of a plain `string`, allowing rich templated content.

#### 21.0.0

##### Added

- `lu-sortable-list` new Angular wrapper component exposing a `small` input and projecting `lu-sortable-list-item` children.
- `lu-sortable-list-item` new Angular wrapper component with `label` (required), `helperMessage`, `clickable`, `unclearable` and `small` inputs and a `delete` output.
- `drag` a `lu-sortable-list-item` input that displays a drag handle and enables drag-and-drop reordering.
