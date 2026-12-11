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
| `alt` | `alt` | `string` | — | — | — | Texte lu par les lecteurs d’écran à la place du tiret. Par défaut, « Non renseigné », et rien quand le tiret est le seul… |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_NO_VALUE_TRANSLATIONS` | `unknown` | — |

## Related files

- 📝 [Code & implementation](./novalue.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-texts-novalue-angular-basic--docs)
