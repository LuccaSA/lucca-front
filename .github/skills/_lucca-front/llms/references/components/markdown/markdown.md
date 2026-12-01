# markdown

## Import

```typescript
import { MarkdownComponent } from '@lucca-front/ng/markdown';
```

## Basic Usage

```html
<lu-markdown [content]="content" headingLevel="1" />
```

## API Reference

### MarkdownComponent (component)

**Selector:** `lu-markdown`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `content` | `content` | `string` | — | ✅ | — | Source markdown à afficher. |
| `headingLevel` | `headingLevel` | `number` | `1` | — | `numberAttribute` | Niveau sémantique du titre de premier niveau (`# Titre`), les suivants étant imbriqués à partir de celui-ci. |

## Related files

- 📝 [Code & implementation](./markdown.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-texts-markdown-angular-basic--docs)
