# novalue

> Dash shown in place of an empty value, read as "not filled in" by screen readers.

## Import

```typescript
import { NoValueComponent } from '@lucca-front/ng/no-value';
```

## Basic Usage

```html
<lu-no-value />
```

## API Reference

### NoValueComponent (component)

**Selector:** `lu-no-value`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `alt` | `alt` | `string` | — | — | — | Texte lu par les lecteurs d’écran à la place du tiret. Par défaut : « Non renseigné ». |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_NO_VALUE_TRANSLATIONS` | `unknown` | — |

## Related files

- 📝 [Code & implementation](./novalue.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-texts-novalue-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.2.0`. Les versions sans changement d'API sont omises.

### 22.2.0

Composant introduit (`NoValueComponent`).
