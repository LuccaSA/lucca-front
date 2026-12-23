# calendar — Code & Implementation

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-date-calendar--docs)

## Angular

### Calendar

```js
import { registerLocaleData } from '@angular/common';
import localesFr from '@angular/common/locales/fr';
import { ChangeDetectionStrategy, Component, input, LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { provideAnimations } from '@angular/platform-browser/animations';
import { ALuDateAdapter, ELuDateGranularity, LuDateGranularity, LuNativeDateAdapter } from '@lucca-front/ng/core';
import { LuCalendarInputComponent, luCalendarInputTranslations, LuDateAdapterPipe } from '@lucca-front/ng/date';
import { ALuDateAdapter, LuNativeDateAdapter } from '@lucca-front/ng/core';
import { LuCalendarInputComponent } from '@lucca-front/ng/date';
```

```html
<lu-calendar [(ngModel)]="date" [min]="min()" [max]="max()" [granularity]="granularity()" [startOn]="startOn()" />

<button type="button" class="button mod-outlined pr-u-marginInlineEnd200" (click)="random()">Random</button>

{{ date | luDate: "full" }}
```
