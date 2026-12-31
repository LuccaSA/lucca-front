---
name: checkbox-switch
description: 'Migre les composants dépréciés Checkbox (`.checkbox`), Switch (`.switch`) et Radio (`.radio`, `.radiosfield`) de Lucca Front vers `lu-checkbox-input`, `lu-switch-input` et `lu-radio-group-input`, sans changer le rendu ni le comportement. Pour Checkbox et Switch, lance le schematic `lu-checkbox-switch`, relit son rapport et traite les cas qu’il n’a pas convertis. Use when migrating deprecated `.checkbox`, `.switch` or `.radio` usages, or when someone says « migrer les checkbox », « migrer les switch », « migrer les radios », « checkbox dépréciée ».'
---

# checkbox-switch

Ce skill migre les champs dépréciés `.checkbox` et `.switch` vers `lu-checkbox-input` et `lu-switch-input` (`@lucca-front/ng/forms`), placés dans un `lu-form-field` (`@lucca-front/ng/form-field`).

Le schematic `lu-checkbox-switch` ne remplace un champ que s’il en comprend chaque partie. Les autres restent intacts, avec leur raison dans un rapport. Ce skill traite ce rapport.

Les radios (`.radio`, `.radiosfield`) n’ont pas de schematic : suivre [radio.md](radio.md) à la place des étapes 1 à 6. Ne migrer que ce que le dev a demandé.

---

## Règles

- **Ni le rendu ni le comportement ne changent.** Un champ dont une partie n’a pas d’équivalent reste en l’état, et va dans le rapport final.
- **Ne jamais inventer un libellé.** Le proposer au dev, qui le valide.
- **Poser la question au dev** quand le code ne permet pas de trancher.
- Les boutons radio (`.radioButtons`) sont hors périmètre.
- Pas de refacto d’opportunité.

## Étape 1 — Prérequis

Vérifier que `lu-checkbox-switch` figure dans `node_modules/@lucca-front/ng/schematics/collection.json`. Sinon, la version de Lucca Front est trop ancienne : s’arrêter et le dire.

## Étape 2 — Schematic

```bash
npx ng g @lucca-front/ng:lu-checkbox-switch
```

Il produit `lu-checkbox-switch-migration-report.md` à la racine du projet.

## Étape 3 — Lignes `not converted`

Une ligne peut porter plusieurs raisons, séparées par `;`. Ne convertir le champ que si **toutes** sont levées.

| Raison | Traitement |
|---|---|
| `no label` | `lu-form-field` exige un libellé. En proposer un à partir du contexte (en-tête de colonne, nom de la ligne, tooltip), avec `hiddenLabel` pour garder le rendu. S’il faut une nouvelle clé de traduction, le dire au dev. |
| `no form control`, `[checked] on the input` | Voir [Champ sans contrôle](#champ-sans-contrôle). |
| `(ngModelChange) without ngModel` | Avec `formControl` ou `formControlName`, cet événement n’est jamais émis par le nouveau composant. Le remplacer par `(change)` si la fonction n’utilise pas `$event` ; sinon `(change)` avec la valeur lue sur le contrôle. |
| `id … is used elsewhere` | `lu-form-field` génère son propre `id`. Un `aria-describedby` se remplace par `inlineMessage` ; un accès depuis le code ou un autre élément reste en l’état. |
| `required`, `aria-required`, `is-required` | L’astérisque vient du validateur du contrôle. Attention : `required` sur `lu-checkbox-input` accepte `false`, alors que sur une checkbox native il impose `true`. Avec un contrôle réactif, utiliser `Validators.requiredTrue` **et** `Validators.required`. Sinon, laisser en l’état. |
| `is-error` (statique ou lié) | `[invalid]` sur `lu-form-field`, avec l’accord du dev : le libellé ne change pas, mais l’état est aussi annoncé aux lecteurs d’écran. |
| `-label-helper, use inlineMessage` | Passer le texte d’aide dans `inlineMessage` de `lu-form-field`. Vérifier le rendu. |
| `[disabled] without ngModel` | Désactiver le contrôle lui-même (`control.disable()`). Vérifier les effets sur `form.value`, qui exclut les contrôles désactivés. |
| `class …` sur le wrapper ou l’input | Classe du projet : lire son CSS. Mise en page seule → la garder sur `lu-form-field`. Sinon, laisser en l’état. |
| `mod-inline` | Pas d’équivalent : mettre les champs dans un conteneur flex avec `pr-u-gap300`, et vérifier le rendu. |
| `palette-… has no effect on lu-switch-input` | La couleur serait perdue. Demander au dev : palette par défaut, ou laisser en l’état. |
| `(focus)`, `(blur)` | Ces événements ne remontent pas depuis l’input natif. `(focusin)` et `(focusout)` remontent. |
| `value on the input, the event handler may read it` | L’input natif du nouveau composant n’a pas de `value`. Passer la valeur directement à la fonction (`(change)="pick(item.id)"`) au lieu de la lire sur `$event.target`, puis convertir. |
| `inline template between quotes` | Passer le `template` du composant entre backticks, puis relancer le schematic. |
| `… is declared in the label and used elsewhere` | Une `#ref` ou un `@let` du libellé sert ailleurs dans le template ou la classe. Sortir la déclaration du libellé si c’est possible, sinon laisser en l’état. |
| `#ref` sur l’input, directives du projet, `a` dans le libellé, `inside another form field` | Laisser en l’état, sauf solution évidente validée par le dev. |

### Champ sans contrôle

`lu-checkbox-input` et `lu-switch-input` lèvent `NgControl not found` sans `ngModel`, `formControl` ni `formControlName`. Passer `[checked]` en `[ngModel]` et garder `(change)`, dont le `$event.target` reste l’input natif :

```html
<!-- Avant -->
<label class="checkbox">
	<input class="checkbox-input" type="checkbox" [checked]="selected()" (change)="toggle($event)" />
	<span class="checkbox-label">{{ name }}</span>
</label>

<!-- Après -->
<lu-form-field label="{{ name }}">
	<lu-checkbox-input [ngModel]="selected()" [ngModelOptions]="{ standalone: true }" (change)="toggle($event)" />
</lu-form-field>
```

Ajouter `FormsModule` aux `imports` du composant. Un champ qui a **à la fois** `[checked]` et un contrôle a deux sources de vérité : demander au dev laquelle garder.

## Étape 4 — Lignes `to review`

- **`id … removed`** et attributs `data-*` déplacés : chercher l’ancien sélecteur dans les tests du projet et les adapter.
- **`label moved to an ng-template`** : comparer la mise en page du libellé avant / après.
- **`tooltip moved`** : vérifier son déclenchement au survol et au clavier.
- **`inside a .form-fieldset`** : le champ gagne 4 px de marge verticale.
- **`name no longer on the native input`** : vérifier que la fonction ne lit pas `$event.target.name`.
- **`… overrides .checkbox`** (ou `.switch`) : le style du composant ne s’applique plus. Reporter la mise en page sur `lu-form-field`, de préférence avec un utilitaire `pr-u-*`, et comparer le rendu.
- **`standalone: false`**, **`several components`** : ajouter les imports indiqués à la main, sans quoi le build échoue.

## Étape 5 — Différences connues

À signaler au dev, même pour les lignes `converted` :

- un contrôle avec `Validators.required` affiche désormais un astérisque ;
- un contrôle invalide et touché passe en rouge ;
- seul le libellé est cliquable, plus l’espace vide à sa droite ;
- le texte d’un champ désactivé est un peu plus foncé.

## Étape 6 — Surcharges SCSS

La section `Style overrides` du rapport liste les sélecteurs qui ne visent plus rien. Les styles globaux n’apparaissent que là : vérifier s’ils touchaient un champ `converted`. Une surcharge de mise en page se réécrit sur le nouveau composant (`.checkboxField`, `.switchField`, `.formLabel`). Ne rien supprimer sans l’accord du dev : il peut rester des champs non convertis.

## Étape 7 — Vérification et rapport

Lancer le build, le lint et les tests. Puis rendre une section **Checkbox et Switch** : champs migrés, écrans à contrôler, champs laissés en l’état avec leur raison, surcharges SCSS traitées. Supprimer ensuite `lu-checkbox-switch-migration-report.md` : il ne doit pas être commité.

---

## Installation dans un projet consommateur

Avec [APM](https://microsoft.github.io/apm/), dans `apm.yml` :

```yaml
dependencies:
  apm:
    - LuccaSA/lucca-front/.github/skills/deprecated-components/checkbox-switch
```

puis `apm install`. Retirer le skill une fois la migration terminée.
