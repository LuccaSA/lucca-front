# chipsfield

> Field where each typed value becomes a chip (`lu-chips-input`), such as a list of email addresses.

## Import

```typescript
import { ChipsInputComponent } from '@lucca-front/ng/forms';
```

## API Reference

### ChipsInputComponent (component)

**Selector:** `lu-chips-input`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `intl` | `intl` | `unknown` | — | — | — | — |
| `placeholder` | `placeholder` | `string` | `''` | — | — | — |
| `hasClearer` | `hasClearer` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `unkillableValues` | `unkillableValues` | `readonly string[]` | `[]` | — | — | — |
| `chipValidator` | `chipValidator` | `((value: string) => boolean) \| null` | `null` | — | — | — |

## Related files

- 📝 [Code & implementation](./chipsfield.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-fields-chipsfield-angular--docs)
