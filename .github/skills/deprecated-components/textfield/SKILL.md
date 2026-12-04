---
name: textfield
description: 'Migre l’ancien textfield de Lucca Front (`.textfield`, `.textfield-label`, `.textfield-messages`…) vers `lu-form-field` + `lu-text-input` ou `lu-textarea-input`, `lu-inline-message` ou les classes `.form-field` / `.formLabel`. Ne remplace que les cas dont le rendu reste identique ou dont l’écart est validé ; tout le reste est laissé tel quel et listé dans un rapport. Use when migrating deprecated `.textfield` usages, when someone says « migrer les textfields », « textfield déprécié », or when a lucca-front-migrate-22-x skill finds `.textfield` left in a project.'
---

# textfield

Ce skill remplace l’ancien textfield (markup CSS `.textfield`) par les composants actuels de Lucca Front :

- `lu-form-field` (`@lucca-front/ng/form-field`) — le libellé, la largeur, la taille, les messages ;
- `lu-text-input` (`@lucca-front/ng/forms`) — le champ texte ;
- `lu-inline-message` (`@lucca-front/ng/inline-message`) — un message sous un champ ;
- les classes HTML `.form-field` et `.formLabel` — quand le contrôle n’est pas un composant Lucca Front.

## Principe

Chaque usage est classé dans l’une de trois catégories :

| Catégorie | Traitement |
|---|---|
| **Exact** — même rendu | Remplacé. |
| **Proche, migré** — un petit écart visuel connu et accepté | Remplacé. |
| **Ignoré** — pas d’équivalent, ou l’interface changerait | **Laissé tel quel**, et listé dans le rapport avec sa raison. |

Un usage n’est remplacé que si **tous** ses éléments (wrapper, mods, contrôle, suffixe, libellé, messages) tombent dans les deux premières catégories. Un seul élément ignoré suffit à ignorer tout le champ.

---

## Règles

- **Ne jamais casser l’interface.** Dans le doute, ignorer. Un champ ignoré n’est pas un échec : il reste fonctionnel et figure dans le rapport.
- **Ne jamais toucher à la logique du formulaire** : noms de contrôles, validateurs, `FormGroup`, `ngModel`, observables, conditions d’affichage.
- **Ne jamais ajouter de validateur.** En particulier, ne pas ajouter `required` pour faire apparaître un astérisque : l’attribut branche une vraie validation.
- **Pas de commentaire dans le code** pour les cas ignorés : ils vont dans le rapport.
- Pas de refacto d’opportunité : on migre les textfields, rien d’autre.

---

## Étape 1 — Inventaire

Chercher dans les templates Angular (`.html` et `template:` inline) :

- les wrappers `.textfield` (sur `<label>` ou `<div>`), y compris `[class.textfield]` ;
- les fragments utilisés hors d’un wrapper : `.textfield-label`, `.textfield-messages` ;
- les surcharges SCSS / CSS qui ciblent `.textfield` (sélecteurs `.textfield`, `.textfield-*`, `:host-context(.textfield)`) ;
- les tests qui ciblent ces classes (`By.css('.textfield…')`, `querySelector`, sélecteurs e2e).

Donner au dev un ordre de grandeur (nombre de fichiers, nombre de wrappers) avant de modifier quoi que ce soit.

## Étape 2 — Classer chaque wrapper `.textfield`

Selon ce qu’il contient :

| Contenu du wrapper | Cible | Section |
|---|---|---|
| un `<input class="textfield-input">` de type `text`, `email`, `password` ou `url` (ou sans `type`), relié à un formulaire | `lu-form-field` + `lu-text-input` | 3.A |
| le même input, relié à aucun formulaire | classes HTML `.form-field` + `.textField` | 3.C bis |
| un `<textarea class="textfield-input">`, relié à un formulaire | `lu-form-field` + `lu-textarea-input` | 3.A bis |
| la même textarea, reliée à aucun formulaire | classes HTML `.form-field` + `.textField` | 3.C bis |
| un `lu-simple-select`, `lu-multi-select` ou `lu-date-input` | `lu-form-field` autour du composant | 3.B |
| un composant maison (`app-*`…) ou un `<select>` natif | classes HTML `.form-field` + `.formLabel` | 3.C |
| un `lu-form-field` déjà en place (classe `.textfield` sur le `lu-form-field`, ou wrapper `.textfield` autour) | retirer le legacy | 3.B bis |
| autre chose (`input[type=number]`, autre `type`, plusieurs contrôles) | — | ignoré |

Puis vérifier les **cas ignorés** de l’Étape 4 : s’il y en a un, le champ entier est ignoré.

## Étape 3 — Remplacer

### 3.A — Champ texte → `lu-form-field` + `lu-text-input`

```html
<!-- avant -->
<label class="textfield mod-long mod-S">
	<input class="textfield-input" type="text" formControlName="name" placeholder="Nom" />
	<span class="textfield-label">Nom</span>
</label>

<!-- après -->
<lu-form-field label="Nom" width="40" size="S">
	<lu-text-input formControlName="name" placeholder="Nom" />
</lu-form-field>
```

Attributs à reporter **tels quels** sur `lu-text-input` : `formControlName`, `[formControl]`, `[(ngModel)]` / `(ngModelChange)`, `[formField]` (signal forms), `name`, `placeholder`, `type`, `autocomplete`, `maxlength`, `minlength`, `required`, `disabled`.

`name` reste sur `lu-text-input` : avec `ngModel` dans un `<form>`, c’est lui qui enregistre le contrôle. L’`<input>` interne n’a plus d’attribut `name` : écart accepté (seuls l’envoi natif du formulaire et l’autocomplétion du navigateur s’en servent).

`id` : `lu-form-field` remplace toujours l’id de l’input par un id généré, il ne peut donc pas être conservé. Le **supprimer** s’il n’est référencé nulle part, après avoir cherché sa valeur dans :

- les templates (`for="…"`, `aria-labelledby`, `aria-describedby`, `aria-controls`, `href="#…"`) ;
- le CSS / SCSS (`#…`) ;
- le TypeScript (`getElementById`, `querySelector('#…')`, `By.css('#…')`) ;
- les tests unitaires et e2e.

Un `id` dynamique (`[id]`, `[attr.id]`) ou référencé → ignoré.

Sans attribut `autocomplete` sur l’ancien input, ne rien ajouter : `lu-text-input` met `autocomplete="off"` par défaut, et la perte des suggestions du navigateur est un écart accepté.

Le contrôle doit être relié à un formulaire (`formControlName`, `[formControl]`, `ngModel` ou `[formField]`) : sans lui, `lu-text-input` ne fonctionne pas → section 3.C bis.

Appliquer ensuite les tables de correspondance (section 3.D).

### 3.A bis — Zone de texte → `lu-form-field` + `lu-textarea-input`

```html
<!-- avant -->
<label class="textfield mod-multiline mod-block">
	<textarea class="textfield-input" [(ngModel)]="comment" placeholder="Votre message"></textarea>
	<span class="textfield-label">Commentaire</span>
</label>

<!-- après -->
<lu-form-field label="Commentaire">
	<lu-textarea-input [(ngModel)]="comment" placeholder="Votre message" />
</lu-form-field>
```

Mêmes règles qu’en 3.A (liaison de formulaire obligatoire, `name`, `id`, `required`, `disabled`, tables de 3.D), avec ces différences :

| Ancien | Nouveau |
|---|---|
| `mod-multiline` sur le wrapper | ne pas poser `rows` (3 par défaut : 88 px au lieu de 80 px, écart accepté) |
| pas de `mod-multiline` | `rows="2"` (même hauteur) |

- `lu-textarea-input` ne prend que `placeholder`, `rows`, `autoResize` et `disableSpellcheck` en plus de la liaison de formulaire. Tout autre attribut sur la textarea → ignoré, en particulier `maxlength` (la limite de saisie serait perdue), `autofocus`, `wrap`, `rows`, `cdkTextareaAutosize` / `cdkAutosize*`.
- Une classe en plus de `textfield-input` sur la textarea (`mod-noResize`, `u-wrap`…) → ignoré.
- Le redimensionnement devient vertical seulement, au lieu de libre sans `mod-multiline` : écart accepté.
- Les mods de comportement et le suffixe de 3.D ne s’appliquent pas : `mod-search`, `mod-clearable`, `mod-password` ou un suffixe → ignoré.

### 3.B — Wrapper autour d’un composant Lucca Front → `lu-form-field`

```html
<!-- avant -->
<label class="textfield mod-standard">
	<lu-simple-select formControlName="owner" [options]="owners" />
	<span class="textfield-label">Responsable</span>
</label>

<!-- après -->
<lu-form-field label="Responsable" width="30">
	<lu-simple-select formControlName="owner" [options]="owners" />
</lu-form-field>
```

Le composant interne ne change pas. Largeur, taille, libellé et messages suivent la section 3.D.

### 3.B bis — `lu-form-field` déjà en place → retirer le legacy

Le champ a déjà été migré, mais l’ancienne classe est restée : sur le `lu-form-field` lui-même, ou sur un wrapper autour.

```html
<!-- avant -->
<lu-form-field class="textfield mod-long pr-u-flexGrow1" label="Catégorie">
	<lu-simple-select formControlName="category" [options]="categories" />
</lu-form-field>

<div class="textfield mod-block is-required">
	<lu-form-field label="Départements">
		<lu-multi-select formControlName="departments" />
	</lu-form-field>
</div>

<!-- après -->
<lu-form-field class="pr-u-flexGrow1" label="Catégorie">
	<lu-simple-select formControlName="category" [options]="categories" />
</lu-form-field>

<lu-form-field label="Départements">
	<lu-multi-select formControlName="departments" />
</lu-form-field>
```

- Retirer `textfield` et ses mods (largeurs, `mod-block`, `mod-outlined`, `palette-neutral`, `is-required`) ; **ne pas** traduire la largeur en `width`.
- Wrapper autour : le supprimer et reporter ses utilitaires `pr-u-*` sur le `lu-form-field` (voir 3.D). Un wrapper qui porte une autre classe, un attribut, une directive ou un `@if` → ignoré.
- Un autre mod legacy (`mod-inline`, `mod-compact`, `mod-material`…) → ignoré.

⚠ Écart accepté : avec le CSS legacy chargé, `.textfield` limitait un `lu-simple-select` ou `lu-multi-select` à environ 12,5rem, quel que soit le mod. Sans la classe, le select prend toute la largeur du `lu-form-field`. `lu-date-input` garde sa largeur fixe.

### 3.C — Wrapper autour d’un composant maison ou d’un `<select>` natif → classes HTML

`lu-form-field` lève une erreur s’il ne trouve pas de contrôle Lucca Front à l’intérieur : on passe donc par les classes HTML.

Conditions, **toutes** obligatoires :

- le wrapper n’a pas d’autre mod qu’une largeur ou `mod-block` (pas de `mod-S`, `mod-XS`, `is-error`, `mod-search`…) ;
- aucune surcharge CSS ne cible `.textfield` dans le composant ni dans le composant maison ;
- aucun test ne cible `.textfield` ou `.textfield-label` pour ce champ.

**Garder la même balise** pour ne pas casser l’association implicite entre le libellé et le contrôle :

```html
<!-- avant -->
<label class="textfield mod-long">
	<app-currency-picker formControlName="currency" />
	<span class="textfield-label">Devise</span>
</label>

<!-- après -->
<label class="form-field mod-width40">
	<span class="formLabel">Devise</span>
	<app-currency-picker formControlName="currency" />
</label>
```

- `<label class="textfield">` → `<label class="form-field">`, et le libellé devient un `<span class="formLabel">` (pas de `<label>` imbriqué).
- `<div class="textfield">` → `<div class="form-field">`, et le libellé devient un `<span class="formLabel">`.
- Le libellé passe **avant** le contrôle (l’ancien wrapper le remettait en premier en CSS).
- Largeur : `mod-widthXX` sur `.form-field`, avec la même table qu’en 3.D.
- Un `<select class="textfield-input">` **garde** sa classe `.textfield-input` : Prisme n’a pas de style pour un `<select>` natif. La migration est **partielle** et doit être signalée comme telle dans le rapport.

### 3.C bis — Champ texte ou zone de texte sans formulaire → classes HTML

Un `<input class="textfield-input">` de type `text`, `email`, `password` ou `url` (ou sans `type`) qui n’est relié à **aucun** formulaire (pas de `formControlName`, `[formControl]`, `ngModel` ni `[formField]`) : souvent une maquette ou un champ purement statique. `lu-text-input` ne fonctionne pas sans formulaire, et en ajouter un toucherait à la logique : on passe donc par les classes HTML du champ texte.

Mêmes conditions qu’en 3.C, **toutes** obligatoires (seule une largeur ou `mod-block` sur le wrapper, en plus des classes sans effet de 3.D ; pas de surcharge CSS ; pas de test). En particulier, `mod-search`, `mod-clearable`, `mod-password` et un suffixe → ignoré.

```html
<!-- avant -->
<label class="textfield palette-neutral mod-outlined mod-short">
	<input class="textfield-input" type="text" placeholder="Extension" />
	<span class="textfield-label">Extension</span>
</label>

<!-- après -->
<label class="form-field mod-width20">
	<span class="formLabel">Extension</span>
	<span class="textField">
		<span class="textField-input">
			<input class="textField-input-value" type="text" placeholder="Extension" />
		</span>
	</span>
</label>
```

- **Garder la même balise** et les mêmes règles de libellé qu’en 3.C (`<span class="formLabel">`, placé avant le champ). Sans `.textfield-label`, ne pas créer de `.formLabel`.
- Envelopper l’input dans `<span class="textField"><span class="textField-input">…</span></span>` : des `<span>`, pas les `<div>` de la documentation, car un `<div>` est interdit dans un `<label>`. Le rendu est identique.
- Sur l’input, remplacer **seulement** la classe `textfield-input` par `textField-input-value`, et retirer un éventuel `is-disabled` (l’état vient de l’attribut `disabled`). Tous les autres attributs restent tels quels (`placeholder`, `disabled`, `aria-required`…). L’input natif étant conservé, `id` et `name` restent dessus tels quels. Les autres cas ignorés de l’Étape 4 s’appliquent (événements DOM, `readonly`, `inputmode`…).
- Un `.textfield-label.pr-u-mask` devient `<span class="formLabel pr-u-mask">`.
- Largeur, astérisque et messages : comme en 3.C.
- Une `<textarea class="textfield-input">` suit les mêmes règles (classe `textField-input-value`). Avec `mod-multiline` sur le wrapper, ajouter `rows="3"` si la textarea n’a pas de `rows` (88 px au lieu de 80 px) ; sans `mod-multiline`, ne rien ajouter. Les exclusions de 3.A bis s’appliquent (`maxlength`, `autofocus`, `wrap`, `cdkTextareaAutosize`, classe en plus…).

### 3.D — Tables de correspondance

#### Largeur

| Ancien | Largeur | `lu-form-field` | Classe HTML | Largeur cible |
|---|---|---|---|---|
| `mod-shorter` | 6rem | `width="10"` | `mod-width10` | 5rem |
| `mod-short` | 9rem | `width="20"` | `mod-width20` | 10rem |
| `mod-default`, `mod-standard` ou aucune classe | 13rem | `width="30"` | `mod-width30` | 15rem |
| `mod-long` | 17rem | `width="40"` | `mod-width40` | 20rem |
| `mod-longer` | 22rem | `width="50"` | `mod-width50` | 25rem |
| `mod-longest` | 28rem | `width="60"` | `mod-width60` | 30rem |
| `mod-block` | 100 % | pas de `width` | pas de `mod-width` | 100 % |
| `mod-shortest` | 3rem | — | — | **ignoré** (pas de palier) |

`mod-standard` n’existe pas dans le SCSS : le champ avait la largeur par défaut.

#### Taille et classes sans effet

| Ancien | Nouveau |
|---|---|
| `mod-S` | `size="S"` (`.form-field.mod-S` en HTML) |
| `mod-XS` | `size="XS"` (`.form-field.mod-XS` en HTML) |
| `mod-outlined`, `mod-white`, `palette-neutral` | supprimer : sans effet dans le SCSS actuel |
| un `mod-*` ou `palette-*` absent du SCSS legacy (`mod-fullWidth`, `mod-outline`, `mod-L`, `mod-code`, `palette-grey`…) | supprimer : sans effet aujourd’hui |

Pour savoir si un mod existe, chercher `.mod-X` / `&.mod-X` dans `node_modules/@lucca-front/scss/src/components/textfields/` et `…/field/`. Dans le doute (mod trouvé ailleurs, `palette-product`…), ignorer le champ.

#### Classes utilitaires du wrapper

| Ancien | Nouveau |
|---|---|
| `pr-u-*` (marges, `padding`, `gap`…) | reporter telles quelles sur le nouvel élément racine (`lu-form-field` ou `.form-field`) |
| `pr-u-width*` | reporter tel quel, et **ne pas** poser de `width` / `mod-widthXX` : l’utilitaire fixe déjà la largeur |

Toute autre classe sur le wrapper (`grid-column`, classe maison…) → ignoré.

#### Comportements (3.A uniquement)

| Ancien | Nouveau |
|---|---|
| `mod-search` | `hasSearchIcon` |
| `mod-clearable` + bouton `.textfield-clear` | `hasClearer`, et supprimer le bouton |
| `mod-password` + bouton afficher / masquer | `type="password"`, et supprimer le bouton |

#### Suffixe (`.textfield-suffix`, `mod-withSuffix`) — 3.A uniquement

| Contenu du suffixe | Nouveau |
|---|---|
| un texte ou une interpolation (`€`, `%`, `{{ currencySymbol }}`) | `[suffix]="{ content: X, ariaLabel: X }"`, avec le même texte dans les deux |
| un seul `<lu-icon icon="…" alt="…">` | `[suffix]="{ icon: '…', ariaLabel: '…' }"`, avec l’`alt` en `ariaLabel` |
| un seul `<lu-icon icon="…">` sans `alt` | `[suffix]="{ icon: '…', ariaLabel: ' ' }"` : l’icône reste décorative |

Retirer `mod-withSuffix` du wrapper.

#### Libellé

| Ancien | Nouveau |
|---|---|
| `.textfield-label` avec un texte ou une interpolation | `label="…"` ou `[label]="…"` |
| `.textfield-label.pr-u-mask` | `label="…" hiddenLabel` |
| `mod-noLabel`, ou pas de `.textfield-label` | `label=" " hiddenLabel` |
| idem, mais l’input a un `aria-label` | `label="<texte de l’aria-label>" hiddenLabel`, et retirer l’`aria-label` |

Pour `mod-noLabel` : le champ reste sans libellé accessible, comme avant. Ce n’est pas à la migration de l’inventer. Mais un `aria-label` existant doit devenir le `label` : `lu-form-field` pose un `aria-labelledby` qui le masquerait.

#### Astérisque (`is-required`, `aria-required`)

`lu-form-field` n’affiche l’astérisque que s’il trouve un validateur.

| Ancien | Nouveau |
|---|---|
| attribut `required` sur l’input (avec `formControlName`, `[formControl]`, `ngModel` ou `[formField]`) | garder `required` sur le contrôle ; retirer `is-required` |
| `Validators.required` (ou `required(…)` dans le schéma des signal forms) trouvé dans le TS **pour ce contrôle** | rien à ajouter ; retirer `is-required` |
| aucun validateur trouvé (classe conditionnelle, `addValidators` à l’exécution, validation serveur…) | **ignoré** |

En 3.C (classes HTML), l’astérisque s’écrit `<sup class="formLabel-required" aria-hidden="true">*</sup>` dans le `.formLabel`.

#### Messages

Avec `lu-form-field` (3.A, 3.B) :

| Ancien | Nouveau |
|---|---|
| `.textfield-messages-helper` avec un texte, sans condition | `inlineMessage="…"` |
| **une seule** `.textfield-messages-error` pour le champ, sous une condition C | `[invalid]="C"` + `errorInlineMessage="…"` |
| `[class.is-error]="C"` sur le wrapper ou l’input, avec le message d’erreur sous la même condition C | `[invalid]="C"` (une seule fois) |

`[invalid]` remplace la règle automatique `invalid && touched` de `lu-form-field` : le message apparaît au même moment qu’avant, et la bordure rouge suit le message.

Dans un `.form-field` en classes HTML (3.C) : chaque message devient un `<lu-inline-message [label]="…" state="error" />` (`state` absent pour une aide). La condition `@if` reste inchangée. Supprimer un `<lu-icon icon="signError">` écrit à la main (sinon l’icône apparaît deux fois), et reporter un éventuel `id` sur `<lu-inline-message>`. En cas de `@for`, un `lu-inline-message` par message.

#### Fragments hors wrapper

| Ancien | Nouveau |
|---|---|
| `.textfield-label` seul, comme libellé de formulaire | même balise, classe `.formLabel` ; `is-required` → `<sup class="formLabel-required" aria-hidden="true">*</sup>` |
| `.textfield-messages` hors de tout `.form-field` | **ignoré** (l’espace au-dessus du message disparaîtrait) |

## Étape 4 — Cas ignorés

Laisser le code tel quel et l’inscrire au rapport si l’un de ces points est présent :

**Mods sans équivalent**
- `mod-compact` (libellé à gauche du champ), `mod-material`, `mod-framed` ou `.form.mod-framed`, `mod-filter`, `mod-radio`, `mod-invert`, `mod-inline`
- `mod-autocomplete` avec une liste `.textfield-options`
- `mod-shortest`
- textarea avec un attribut ou une classe non pris en charge (voir 3.A bis)

**États sans équivalent**
- `is-warning`, `is-success`, `is-valid`, `is-loading`
- astérisque sans validateur trouvé

**Contrôle**
- `input[type=number]`, ou un autre `type` que `text`, `email`, `password`, `url`
- input sans `formControlName`, `[formControl]`, `ngModel` ni `[formField]`, qui ne remplit pas les conditions de 3.C bis
- `readonly`, `inputmode` (non pris en charge par `lu-text-input`)
- `id` dynamique ou référencé ailleurs (voir 3.A)
- événements DOM sur l’input (`(blur)`, `(focus)`, `(keyup)`, `(input)`…), référence de template (`#input`) ou directive d’attribut maison sur l’input
- plusieurs contrôles dans le même wrapper

**Libellé**
- libellé avec du HTML (icône, lien, tooltip) ou du control flow (`@if`…)

**Suffixe**
- suffixe en ancienne police d’icônes (`lf-icon`, `icon-*`), souvent un `calendar` à côté d’un champ date
- `mapGlobe` ou culture : c’est un champ multilingue (`lu-multilanguage-input`), pas un champ texte
- suffixe interactif (`<a>`, `<button>`, `(click)`), avec un `tag`, un `@if` ou plusieurs éléments (sauf le bouton du mot de passe, couvert par `type="password"`)

**Messages**
- plusieurs `.textfield-messages-error` pour un même champ (un par type d’erreur, ou `@for`) avec `lu-form-field`
- message porté par un composant maison (`app-…-error`, formly…)
- aide et erreur affichées en même temps
- `.textfield-messages-warning`, `-success`, `-valid`
- `is-error` et message d’erreur sous des conditions différentes

**Contexte**
- `.textfield` dynamique (`[class.textfield]`, `[ngClass]`)
- autre classe qu’un utilitaire `pr-u-*` sur le wrapper (`grid-column`, classe maison…)
- surcharge SCSS / CSS qui cible `.textfield` ou ses enfants pour ce champ
- test qui cible `.textfield`, `.textfield-input` ou `.textfield-label` pour ce champ (sauf accord du dev pour mettre le test à jour)

## Étape 5 — Imports

Ajouter dans les `imports` du composant standalone (ou du `NgModule` qui le déclare) ce qui est utilisé :

```ts
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { TextareaInputComponent, TextInputComponent } from '@lucca-front/ng/forms';
import { InlineMessageComponent } from '@lucca-front/ng/inline-message';
```

**Styles des classes HTML (3.C et 3.C bis)** : le CSS de `.form-field`, `.formLabel` et `.textField` n’est embarqué que par le composant `lu-form-field`. Sur un écran qui n’en affiche aucun, ces classes restent sans style, sauf si le projet charge ce CSS globalement. Vérifier les styles globaux du projet (`styles.scss`, ou le fichier déclaré dans `styles` d’`angular.json`) :

- s’ils importent `@lucca-front/scss/src/main-all` ou `@lucca-front/scss/src/components` : rien à faire ;
- sinon, y ajouter une seule fois, selon ce qui est utilisé :

```scss
@use '@lucca-front/scss/src/components/form'; // .form-field (3.C, 3.C bis)
@use '@lucca-front/scss/src/components/formLabel'; // .formLabel (3.C, 3.C bis, .textfield-label seul)
@use '@lucca-front/scss/src/components/textField'; // .textField (3.C bis)
```

## Étape 6 — Vérification

1. Build Angular du projet, puis lint.
2. Tests unitaires des composants modifiés.
3. Contrôle visuel des écrans touchés, en priorité :
   - les largeurs (écart de 1 à 3rem attendu) ;
   - les champs en erreur : le message et la bordure rouge apparaissent ensemble, au même moment qu’avant ;
   - les selects d’un `lu-form-field` dont on a retiré `.textfield` (3.B bis) : ils passent en pleine largeur ;
   - les suffixes ;
   - les champs `hasClearer` / `type="password"` (le bouton du composant remplace l’ancien).

## Rapport

Terminer par un rapport en trois sections :

1. **Migrés** — fichier, nombre de champs, cible (`lu-text-input`, `lu-textarea-input`, `lu-form-field` autour d’un composant, classes `.form-field` / `.textField`, `lu-inline-message`, `.formLabel`).
2. **Migrés partiellement** — wrappers passés en `.form-field` dont le contrôle garde `.textfield-input` (`<select>` natif) : fichier et ligne.
3. **Ignorés** — fichier, ligne, raison (reprendre le libellé de l’Étape 4). Regrouper par raison quand elles sont nombreuses.
