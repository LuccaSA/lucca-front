# Radio

Migre les groupes `.radio` vers `lu-radio-group-input` et `lu-radio` (`@lucca-front/ng/forms`). Aucun schematic : chaque groupe se convertit à la main, avec les règles de [SKILL.md](SKILL.md).

L’unité à migrer est le **groupe** : tous les `.radio-input` liés au même contrôle ou, sans contrôle, ceux qui règlent la même valeur. Leurs `name` peuvent différer. Convertir le groupe en entier ou pas du tout.

Vérifier d’abord que `node_modules/@lucca-front/ng` exporte `RadioGroupInputComponent`. Sinon, la version de Lucca Front est trop ancienne : s’arrêter et le dire.

## 1. Recenser

Chercher `radio-input`, `radio-label` et `radiosfield` dans les templates (`.html` et `template` des `.ts`), puis `.radio` et `.radiosfield` dans les styles. Présenter la liste au dev et attendre son accord avant de modifier, avec pour chaque groupe : à convertir, à valider ou laissé en l’état.

## 2. Laisser en l’état

- **`.radioButtons`** : le composant de remplacement change l’apparence. Ne pas migrer, le signaler dans le rapport.
- **Composants maison** construits sur `.radio` (étoiles, échelle de notes, libellé avant l’input, carte cliquable).
- **`palette-*`** autre que `palette-product` : `lu-radio` ignore la palette, la couleur serait perdue. `palette-product` se retire.
- **Champ encadré** (`mod-framed` sur le `.radiosfield` ou sur le `.form` autour) : le cadre serait perdu.
- **Un autre champ dans une option** (texte, select) : `lu-radio` place son contenu dans un `label`. Demander au dev.
- **Options réparties dans plusieurs composants**, ou dans un `ng-template` affiché hors du groupe : `lu-radio` doit être créé dans son `lu-radio-group-input`.
- **`(click)` qui agit aussi sur l’option déjà choisie** (la désélectionner, par exemple) ou qui annule la sélection : pas d’équivalent.
- **Options réparties dans plusieurs blocs**, avec chacun sa légende ou d’autres contenus.
- Directives du projet ou `#ref` sur l’input.

Classe du projet sur une option ou autour : lire son CSS. Mise en page seule → la garder sur `lu-radio`, ou garder le `div` autour de `lu-radio` (hors `inline`). Sinon, ou si le CSS est introuvable, laisser en l’état.

## 3. Choisir la structure

| Avant | Après |
|---|---|
| Légende visible (`legend`, `.radiosfield-label`) | `lu-form-field` avec `label` |
| Légende masquée (`pr-u-mask`, `u-mask`) | `lu-form-field` avec `label` et `hiddenLabel`. Les options descendent de 4 px. |
| Pas de légende, plusieurs options dans un `.radiosfield-input`, lui-même dans un `.radiosfield` | `lu-radio-group-input` seul, avec `class="pr-u-displayFlex pr-u-flexDirectionColumn pr-u-gap50"` |
| Pas de légende, autres cas (une option par `.radiosfield-input`, pas de `.radiosfield`) | `lu-radio-group-input` seul, sans classe : les options se touchaient déjà |
| `mod-inline` ou `.radiosfield-input.mod-row`, avec légende | `lu-form-field` avec `label` et `inline` (plus `hiddenLabel` si la légende est masquée). Les options se rapprochent d’environ 8 px. |
| `mod-inline` ou `.radiosfield-input.mod-row`, sans légende | `lu-radio-group-input` seul, avec `class="pr-u-displayFlex pr-u-flexWrapWrap pr-u-gap300"` |

- **`mod-inline` dans un `.radiosfield` sans `mod-row`** : il n’avait pas d’effet, les options s’empilaient. Les traiter comme des options sans `mod-inline`.
- **Marges du `.radiosfield`** : sur `lu-form-field`, avec `pr-u-displayBlock`. Son élément est `inline` ici, une marge seule n’a pas d’effet.
- **`div` autour de chaque option** dans un `mod-row` : les retirer, `inline` espace les options d’après leur position dans le groupe.
- **Grille autour du groupe** : la garder, retirer seulement `radiosfield`. `grid-column` et son `style="--grid-colspan…"` passent sur l’élément qui remplace `.radiosfield-input`.

Un groupe sans légende n’a pas de nom pour les lecteurs d’écran. Proposer au dev un `aria-label` sur `lu-radio-group-input`, sans l’inventer.

```html
<!-- Avant -->
<fieldset class="radiosfield">
	<legend class="radiosfield-label">{{ legend }}</legend>
	<div class="radiosfield-input">
		@for (option of options; track option.id) {
			<label class="radio">
				<input class="radio-input" type="radio" name="choice" formControlName="choice" [value]="option.id" />
				<span class="radio-label">
					{{ option.name }}
					<div class="radio-label-helper">{{ option.help }}</div>
				</span>
			</label>
		}
	</div>
</fieldset>

<!-- Après -->
<lu-form-field label="{{ legend }}">
	<lu-radio-group-input formControlName="choice">
		@for (option of options; track option.id) {
			<lu-radio [value]="option.id" [inlineMessage]="option.help">{{ option.name }}</lu-radio>
		}
	</lu-radio-group-input>
</lu-form-field>
```

Ajouter `RadioGroupInputComponent` et `RadioComponent` aux `imports` du composant, plus `FormFieldComponent` si besoin. Dans un composant `standalone: false`, les ajouter à son module.

## 4. Reporter les attributs

| Sur l’ancien `.radio` | Après |
|---|---|
| `ngModel`, `formControl`, `formControlName` (répété sur chaque option) | Une seule fois, sur `lu-radio-group-input`. Si les options n’ont pas toutes le même contrôle, laisser en l’état. |
| `(ngModelChange)` avec `ngModel` | Une seule fois, sur le groupe. Si la fonction change selon l’option, mettre `(change)` sur chaque `lu-radio` et remplacer `$event`, qui devient un événement du DOM, par la valeur de l’option : `(ngModelChange)="chooseA($event)"` devient `(change)="chooseA(option.id)"`. |
| `(ngModelChange)` avec `formControl` ou `formControlName` | Jamais émis par le nouveau composant. Utiliser `(change)` sur le groupe si la fonction n’utilise pas `$event` ; sinon passer la valeur, avec `(change)="pick(option.id)"` sur `lu-radio`. |
| `formControlName` (ou `formControl`) **et** `[(ngModel)]` | Garder les deux sur le groupe, mais `[ngModel]` seul : la version à double sens ne serait plus mise à jour. Ajouter `(change)="selected = option.id"` sur `lu-radio`. |
| `value`, `[value]` | Tel quel sur `lu-radio`, sans changer le type : `value="true"` est une chaîne, `[value]="true"` un booléen. |
| `(change)` | Sur `lu-radio`. Si la fonction lit `$event.target.value`, elle recevrait `on` : lui passer la valeur directement. |
| `(click)` | Sur `lu-radio`, il serait appelé deux fois au clic sur le libellé. Le passer en `(change)` seulement si la fonction ne fait que réagir à un nouveau choix, en remplaçant `$event` si elle l’utilise. `(change)` n’est pas émis au clic sur l’option déjà choisie et ne peut pas annuler la sélection : si la fonction en dépend (`preventDefault()`, action à chaque clic), laisser en l’état. Dans le doute, demander au dev. |
| `disabled`, `[disabled]` sur une option | Sur `lu-radio`. Attention : dans un `form`, avec `ngModel` et un même `name`, `[disabled]` sur une option bloquait tout le groupe. Demander au dev lequel des deux est voulu. Si tout le groupe est désactivé : `[disabled]` sur le groupe avec `ngModel`, sinon `control.disable()`. |
| `checked` avec un contrôle | Retirer, la valeur vient du contrôle. |
| `[checked]` ou `checked` sans contrôle | Voir ci-dessous. |
| `name` | Retirer, le groupe génère le sien. Exception : `ngModel` dans un `form`, le garder sur le groupe (sans lui, Angular lève `NG01352`). Si les options avaient des `name` différents, en choisir un et vérifier que le code ne lit pas les autres dans `form.value`. |
| `id`, `for` | Retirer, après avoir vérifié que ni les tests, ni le code, ni un autre élément ne les utilisent. Sinon, laisser en l’état. Le code qui ne servait qu’à générer ces `id` devient inutile : le signaler, sans le supprimer. |
| `translate="KEY"`, `[translate]` sur la légende ou le libellé | Le pipe : `label="{{ 'KEY' \| translate }}"`, `{{ 'KEY' \| translate }}` dans `lu-radio`. Ajouter `TranslatePipe` aux `imports`. |
| `required`, `aria-required`, `is-required`, `u-asterixRequiredAfter` | Retirer la classe. Garder `required` sur le groupe avec `ngModel`, ou `Validators.required` sur le contrôle : l’astérisque en vient. Si le contrôle n’était pas requis, demander au dev. |
| `mod-S` | `size="S"` sur `lu-radio-group-input`. |
| `.radio-label-helper` | `inlineMessage` sur `lu-radio`. |
| Classes `pr-u-margin*`, `data-*` | Sur `lu-radio`. Adapter les tests qui ciblent l’input. |

### Groupe sans contrôle

`lu-radio-group-input` lève `NgControl not found` sans contrôle. La valeur comparée dans `[checked]` devient le `[ngModel]` du groupe :

```html
<!-- Avant -->
<label class="radio">
	<input class="radio-input" type="radio" name="method" [checked]="method === 'password'" (change)="pick('password')" />
	<span class="radio-label">{{ passwordLabel }}</span>
</label>
<label class="radio">
	<input class="radio-input" type="radio" name="method" [checked]="method === 'key'" (change)="pick('key')" />
	<span class="radio-label">{{ keyLabel }}</span>
</label>

<!-- Après -->
<lu-radio-group-input [ngModel]="method" [ngModelOptions]="{ standalone: true }" (ngModelChange)="pick($event)">
	<lu-radio value="password">{{ passwordLabel }}</lu-radio>
	<lu-radio value="key">{{ keyLabel }}</lu-radio>
</lu-radio-group-input>
```

Ajouter `FormsModule` aux `imports`. `[ngModelOptions]="{ standalone: true }"` n’est utile que dans un `form`, pour ne pas ajouter de valeur à `form.value`.

Si les `[checked]` sont des booléens distincts (`isPassword`, `isKey`), chercher la valeur dont ils dépendent et la proposer au dev. S’il n’y en a pas, laisser en l’état. Un `checked` fixe correspond à la valeur initiale de la propriété : vérifier que c’est bien la même.

## 5. Différences à signaler

- un groupe dans `lu-form-field` dont le contrôle a `Validators.required` affiche un astérisque ;
- un contrôle invalide et touché passe en rouge ;
- des options au `name` différent forment désormais un seul groupe : les flèches du clavier passent de l’une à l’autre ;
- dans un `fieldset` désactivé, les ronds deviennent gris ;
- seul le libellé de l’option est cliquable, plus l’espace vide à sa droite ;
- le texte d’une option désactivée est un peu plus foncé ;
- les surcharges SCSS de `.radio` et `.radiosfield` ne s’appliquent plus : les réécrire sur `.radioField` et `.formLabel`, ou laisser le groupe en l’état.

## 6. Vérifier

Pour chaque groupe converti : la bonne option est sélectionnée à l’ouverture, le choix est enregistré à la souris et avec les flèches du clavier, et le rendu est comparé avant / après. Lancer ensuite le build, le lint et les tests, puis ajouter une section **Radio** au rapport : groupes migrés, écrans à contrôler, groupes laissés en l’état avec leur raison, `.radioButtons` restants.
