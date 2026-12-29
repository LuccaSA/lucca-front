# timeline

## Import

```typescript
import { TimelineStepComponent, TimelineComponent } from '@lucca-front/ng/timeline';
```

## Basic Usage

```html
<lu-timeline> <lu-timeline-step label="Step 1" /> <lu-timeline-step label="Step 2" /> <lu-timeline-step label="Step 3" />
</lu-timeline>
```

## API Reference

### TimelineStepComponent (component)

**Selector:** `lu-timeline-step`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `label` | `label` | `PortalContent` | — | ✅ | — | — |
| `state` | `state` | `TimelineStepState \| null` | `null` | — | — | — |
| `description` | `description` | `PortalContent \| null` | `null` | — | — | — |
| `assignee` | `assignee` | `string \| null` | `null` | — | — | — |
| `automatic` | `automatic` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `date` | `date` | `Date \| null` | `null` | — | — | — |

### TimelineComponent (component)

**Selector:** `lu-timeline`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `horizontal` | `horizontal` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `current` | `current` | `number` | `1` | — | `luNumberAttribute` | — |
| `collapsable` | `collapsable` | `boolean` | `false` | — | `luBooleanAttribute` | — |

## Related files

- 📝 [Code & implementation](./timeline.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-listings-timeline-angular-basic--docs)
