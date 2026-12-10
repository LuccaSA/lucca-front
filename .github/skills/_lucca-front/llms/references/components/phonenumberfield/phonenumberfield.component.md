# phonenumberfield — Code & Implementation

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-fields-phonenumberfield-angular--docs)

## Angular

Component selector : `lu-phone-number-input`

### Number input

```js
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { FORM_FIELD_SIZE, FormFieldComponent } from '@lucca-front/ng/form-field';
import { CountryCode, PHONE_NUMBER_INPUT_AUTOCOMPLETE, PhoneNumberInputComponent, validPhoneNumber } from '@lucca-front/ng/forms/phone-number-input';
import { INLINE_MESSAGE_STATE } from '@lucca-front/ng/inline-message';
```

```html
<lu-form-field [rolePresentationLabel]="true">
	<lu-phone-number-input label="Phone" [(value)]="model.example" (countryChange)="onCountryChange($event)" />
</lu-form-field>
<pr-story-model-display>{{ model.example }}</pr-story-model-display>
```

```html
<phone-number-input-signal-forms-story />
```
