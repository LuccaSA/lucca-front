# simple-select — Code & Implementation

📖 [Storybook documentation](https://lucca-front.lucca.io/v{version}/storybook/?path=/docs/documentation-forms-fields-simple-select-angular--docs)

## Angular

Component selector : `lu-simple-select`

Sur les petits écrans, la sélection peut s'ouvrir en bottom sheet plutôt qu'en popover. Ce comportement est désactivé par défaut. Pour l'activer, ajoutez ce *provider* global dans votre fichier `app.config.ts` :

### Appeler une API

Pour un format de retour V3 ou V4 sans customisation de l'affichage (l'entité doit avoir une propriété `name`), il suffit de donner l'API à appeler :

### Personnaliser l'affichage

Dans le cas d'une personnalisation de l'option et/ou de la valeur affichée, il est nécessaire de créer votre propre directive en s'aidant de `LuCoreSelectApiV4Directive` ou de `LuCoreSelectApiV3Directive` :

### API non conventionnelle (sans id)

Dans le cas d'un appel API ne rentrant pas dans le moule habituel, il est nécessaire de créer votre propre directive en s'aidant de `ALuCoreSelectApiDirective` :

### Select

```js
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { LuOptionDirective } from '@lucca-front/ng/core-select';
```

```html
<lu-form-field>
	<lu-simple-select
		placeholder="Placeholder"
		clearable
		inputTabindex="0"
		(panelOpened)="panelOpened()"
		(panelClosed)="panelClosed()"
		(highlightedOption)="highlightedOption($event)"
		(nextPage)="nextPage()"
		(addOption)="addOption($event)"
		[options]="legumes | filterLegumes: clue"
		(clueChange)="clue = $event; clueChange($event)"
		[(ngModel)]="model.example"
	></lu-simple-select>
</lu-form-field>
<pr-story-model-display>{{ model.example | json }}</pr-story-model-display>
```
