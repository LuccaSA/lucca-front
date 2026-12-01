# priority-level

## Import

```typescript
import { PriorityLevelComponent } from '@lucca-front/ng/priority-level';
```

## API Reference

### PriorityLevelComponent (component)

**Selector:** `lu-priority-level`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `level` | `level` | `unknown` | — | ✅ | `luNumberAttribute` | Niveau de priorité affiché. |
| `size` | `size` | `'S' \| 'M' \| 'L'` | `'M'` | — | — | Modifie la taille du composant. |
| `intl` | `intl` | `unknown` | — | — | — | — |
| `hiddenLabel` | `hiddenLabel` | `boolean` | `false` | — | `booleanAttribute` | Masque visuellement le libellé (accessible aux lecteurs d’écran) et l’affiche dans une tooltip sur l’icône. |

## Related files

- 📝 [Code & implementation](./priority-level.component.md)
- 🎨 [Design guidelines](./priority-level.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-texts-priority-level-angular--docs)
