# dateinput — Code & Implementation

**Sommaire**

- Angular
  - Utilisation
  - Configuration
  - Configuration avancée
  - Input
  - Input field

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-date2-dateinput--docs)

## Angular

Component selector : `lu-date-input`

DateInput (`lu-date-input`) est le composant qui vient remplacer et moderniser `lu-date-picker`, il est fait pour s'intégrer dans un `lu-form-field` comme tous les composants `lu-***-input`.

### Utilisation

Le composant s'utilise via la balise `lu-form-field` et supporte `ngModel` ainsi que `formControl` comme tous les composants d'input nouvelle génération au sein de lucca-front.

### Configuration

Il est possible d'utiliser `lu-date-input` de plusieurs façons différentes, via ses inputs, tout d'abord:

- `min` et `max`, servent à définir les dates minimales et maximales sélectionnables. Ce sont **des validateurs** : une valeur hors bornes fait remonter l'erreur `{ min: true }` ou `{ max: true }` sur le `FormControl`.
- `hideToday` permet de désactiver le style spécifique appliqué au jour en cours.
- `hasTodayButton` permet d'ajouter un bouton "aujourd'hui", automatiquement traduit via `Intl`, qui sélectionne la date d'aujourd'hui.
- `hideWeekend` permet de désactiver le style spécifiques des jours du weekend.
- `clearable` permet d'ajouter un bouton "clear" à la fin de l'input.
- `humanized` permet d'afficher la date en langage naturel lorsque le champ n'a pas le focus.

#### `humanized` : affichage en langage naturel

Par défaut, la date sélectionnée est affichée au format numérique de la locale (`31/12/2026`). Avec `humanized`, elle est remplacée par sa formulation naturelle **uniquement lorsque le champ n'a pas le focus** :

- en mode `day` : « Hier », « Aujourd'hui » et « Demain » ; toute autre date conserve son format numérique ;
- en mode `month` : le nom du mois en version abrégée suivi de l'année (« Mars 2026 », « Juil. 2026 ») ;
- en modes `week` et `year` : rien ne change, il n'existe pas de formulation naturelle pertinente.

Les libellés viennent d'`Intl` (`RelativeTimeFormat` et `DateTimeFormat`), ils sont donc traduits dans toutes les locales sans clé de traduction, et la première lettre est passée en majuscule.

L'option ne concerne que l'**affichage** : dès que l'utilisateur donne le focus au champ, la valeur numérique éditable est restaurée. Il n'est donc jamais possible de saisir « aujourd'hui » au clavier, et la validation du `FormControl` continue de porter sur la valeur numérique.

L'affichage humanisé s'applique aussi au mode présentation (`presentation` sur le `lu-form-field`) et au rendu en filter pill, qui n'ont jamais le focus.

`lu-date-range-input` n'est pas concerné à ce jour.

#### Bornes `min` / `max` : limites actuelles

En mode `day`, les bornes sont **inclusives à la journée** : l'heure portée par la valeur est ignorée des deux côtés. `[min]="new Date()"` laisse donc le jour même sélectionnable, quelle que soit l'heure.

Les deux inputs acceptent une `Date` ou une string `yyyy-MM-dd`, et les interprètent comme un **jour calendaire local**. N'y passez donc qu'une valeur qui ne transporte pas d'instant :

- ✅ `'2026-12-31'`, `new Date()`, `new Date(2026, 11, 31)`, `new Date('2026-12-31T00:00:00')`
- ❌ `new Date('2026-12-31')` — interprété en UTC par JS, contrairement à la forme avec `T00:00:00`
- ❌ toute `Date` issue d'un instant horodaté (`…T00:00:00Z`, `…+01:00`)
- ❌ le résultat d'une fonction `date-fns` appliquée à une string : `subDays('2026-12-31', 1)` convertit la string en UTC avant de calculer

Les formes ❌ sont décalées d'un jour dans les fuseaux à l'ouest de Greenwich — et, pour les instants de soirée, à l'est. Le symptôme est soit une date valide non sélectionnable, soit une date hors bornes acceptée sans erreur.

Par défaut le composant manipule des objets `Date` ; avec `format="date-iso"`, la valeur du `FormControl` est une string `yyyy-MM-dd`. Le premier jour de la semaine ainsi que les jours du weekend sont récupérés via la locale Angular, car à ce jour, l'implémentation proposée dans `Intl` n'est pas présente dans Firefox.

### Configuration avancée

Dans le cas ou la donnée attendue doit être un mois ou une année, il est possible de passer par l'input `mode` et spécifier `day`, `month` ou `year` (ce qui correspond au type `CalendarMode`) en fonction de la donnée attendue.
Dans tous les cas, le date sera au début de la période sélectionnée, exemples:

- Si l’utilisateur sélectionne le 8/10/2024 en mode `day`, la date sélectionnée sera `Tue Oct 08 2024 00:00:00 GMT+0200 (heure d’été d’Europe centrale)`
- Si l’utilisateur sélectionne 10/2024 en mode `month`, la date sélectionnée sera `Tue Oct 01 2024 00:00:00 GMT+0200 (heure d’été d’Europe centrale)`
- Si l’utilisateur sélectionne 2024 en mode `year`, la date sélectionnée sera `Mon Jan 01 2024 00:00:00 GMT+0100 (heure normale d’Europe centrale)`

Il vous reste donc à appeler la méthode que vous souhaitez sur l'objet date pour récupérer ce qui compte dans votre contexte.

Il est également possible, via l'input `getCellInfo`, de mettre des classes ou états personnalisés sur des cellules spécifiques.

La signature de cette méthode est `(day: Date, mode: CalendarMode) => CellStatus`, voici un exemple:

Enfin, il est possible de spécifier des `ranges` via l'input du même nom. Chaque range (de type `DateRange`) sera alors affiché dans le calendrier, au niveau spécifié par sa variable `scope`, ou, à défaut, en vue `day` uniquement.

### Input

```js
import { LOCALE_ID } from '@angular/core';
import { CALENDAR_MODE, DATE2_CLEAR_BEHAVIOR, DATE_FORMAT_CONST, DateInputComponent, luDate2Translations } from '@lucca-front/ng/date2';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { IconComponent } from '@lucca-front/ng/icon';
```

```html
<lu-form-field label="Date input example" inlineMessage="Inline message example">
	<lu-date-input
		[(value)]="selected"
		[min]="min"
		[max]="max"
		[focusedDate]="focusedDate"
		format="date"
		(panelOpened)="panelOpened()"
		(panelClosed)="panelClosed()"
	/>
</lu-form-field>

<pr-story-model-display>{{ selected }}</pr-story-model-display>
```

```html
<lu-form-field label="Date input example" inlineMessage="Inline message example">
	<lu-date-input
		[(value)]="selected"
		[min]="min"
		[max]="max"
		[focusedDate]="focusedDate"
		humanized
		format="date"
		(panelOpened)="panelOpened()"
		(panelClosed)="panelClosed()"
	/>
</lu-form-field>

<pr-story-model-display>{{ selected }}</pr-story-model-display>
```

```html
<lu-form-field label="Date input example" inlineMessage="Inline message example">
	<lu-date-input
		[(value)]="selected"
		[min]="min"
		[max]="max"
		[focusedDate]="focusedDate"
		mode="week"
		format="date"
		(panelOpened)="panelOpened()"
		(panelClosed)="panelClosed()"
	/>
</lu-form-field>

<pr-story-model-display>{{ selected }}</pr-story-model-display>
```

### Input field

```js
import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, LOCALE_ID, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { CALENDAR_MODE, DATE2_CLEAR_BEHAVIOR, DateInputComponent, validDate } from '@lucca-front/ng/date2';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
```

```html
<lu-form-field>
	<lu-date-input [(value)]="selected" [min]="min" [max]="max" autocomplete="off" />
</lu-form-field>
<pr-story-model-display>{{ selected }}</pr-story-model-display>
```

```html
<date-input-signal-forms-story />
```
