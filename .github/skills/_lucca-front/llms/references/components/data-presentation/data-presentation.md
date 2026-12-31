# data-presentation

> Read-only label and value pair, to display data in a form layout.

## Import

```typescript
import { DataPresentationComponent } from '@lucca-front/ng/form-field';
```

## Basic Usage

```html
<lu-data-presentation label="Label">Value</lu-data-presentation>
```

## API Reference

### DataPresentationComponent (component)

**Selector:** `lu-data-presentation`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `label` | `label` | `PortalContent` | — | ✅ | — | Libellé de la donnée. La valeur correspond au contenu projeté. [PortalContent] |
| `noValue` | `noValue` | `boolean` | `false` | — | `luBooleanAttribute` | Affiche un tiret lorsqu’aucune valeur n’est renseignée, accompagné d’un texte masqué pour les lecteurs d’écran. |
| `size` | `size` | `'S' \| null` | `null` | — | — | Taille du composant. |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `FORM_FIELD_INSTANCE` | `FormFieldComponent` | — |
| `LU_FORM_FIELD_TRANSLATIONS` | `unknown` | — |

## Related files

- 📝 [Code & implementation](./data-presentation.component.md)
- 🎨 [Design guidelines](./data-presentation.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-data-presentation-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.0.0

~ `noValue` : transform booleanAttribute → luBooleanAttribute
