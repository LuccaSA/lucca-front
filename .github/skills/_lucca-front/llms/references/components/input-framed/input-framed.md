# input-framed

> Radio or checkbox in a large frame, for a choice with a strong impact.

## Import

```typescript
import { InputFramedComponent } from '@lucca-front/ng/form-field';
```

## Basic Usage

```html
<lu-form-field label="Label" errorInlineMessage="Error inline message"> <lu-radio-group-input [(ngModel)]="example" framed required> <lu-radio value="A"> Option A </lu-radio> <lu-radio value="B"> Option B </lu-radio> <lu-radio value="C" disabled> Option C </lu-radio> <lu-radio value="D"> Option D </lu-radio> </lu-radio-group-input> </lu-form-field>
```

## API Reference

### InputFramedComponent (component)

**Selector:** `lu-input-framed`

#### Inputs

| Property | Binding name | Type | Default | Required | Transform | Description |
|----------|-------------|------|---------|----------|-----------|-------------|
| `framedPortal` | `framedPortal` | `PortalContent \| null` | `null` | — | — | — |
| `center` | `center` | `boolean` | `false` | — | `luBooleanAttribute` | Aligne le champ et son illustration verticalement lorsque le label est trop court. |
| `size` | `size` | `InputFramedSize \| null` | `null` | — | — | Modifie la taille du composant. |

### Injection tokens

| Token | Type | Description |
|-------|------|-------------|
| `FORM_FIELD_INSTANCE` | `FormFieldComponent` | — |
| `LU_FORM_FIELD_TRANSLATIONS` | `unknown` | — |
| `INPUT_FRAMED_INSTANCE` | `InputFramedComponent` | — |

## Related files

- 📝 [Code & implementation](./input-framed.component.md)
- 🎨 [Design guidelines](./input-framed.design.md)
- 📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-input-framed-angular-basic--docs)

## Changelog

> Diff structurel de l'API (selectors, inputs, outputs, models) entre versions stables, depuis `v21.4.4` jusqu'à `v22.1.3`. Les versions sans changement d'API sont omises.

### 22.0.0

~ `center` : transform booleanAttribute → luBooleanAttribute
