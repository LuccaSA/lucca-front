# timeline

## Import

```typescript
import { TimelineStepComponent, TimelineComponent } from '@lucca-front/ng/timeline';
```

## Basic Usage

```html
<lu-timeline [current]="current"> <lu-timeline-step label="Réception" automatic [date]="receivedOn" /> <lu-timeline-step label="Validation" assignee="Paul Martin" [date]="pastDate" description="Le dossier a été validé sans réserve." /> <lu-timeline-step label="Confirmation" assignee="Marie Bragoulet" [state]="state" [date]="date" description="La banque a refusé le prélèvement : les fonds du compte sont insuffisants."> <button type="button" luButton size="S">Relancer le prélèvement</button> </lu-timeline-step> <lu-timeline-step label="Paiement" assignee="Marie Bragoulet" /> <lu-timeline-step label="Virement" />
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
| `intl` | `intl` | `unknown` | — | — | — | — |
| `horizontal` | `horizontal` | `boolean` | `false` | — | `luBooleanAttribute` | — |
| `current` | `current` | `number` | `1` | — | `luNumberAttribute` | — |
| `collapsable` | `collapsable` | `boolean` | `false` | — | `luBooleanAttribute` | — |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `LU_TIMELINE_TRANSLATIONS` | `unknown` | — |

## Related files

- 📝 [Code & implementation](./timeline.component.md)

- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-listings-timeline-angular-basic--docs)
