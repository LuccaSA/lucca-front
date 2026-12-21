---
name: qa-luccasa-breaking-check
description: "Vérifie si une PR Lucca Front peut casser les applications de l'organisation LuccaSA : extrait ce qu'elle change dans la surface publique (classes et variables CSS, mise en page, DOM des templates, inputs / outputs / models, sélecteurs), cherche ces usages dans le code de l'organisation et rend un verdict 🟢 / 🟠 / 🔴 avec les usages concernés. Deux profondeurs : low (défaut, ≈ 1 à 3 min) et high. À lancer quand l'utilisateur demande si une PR est breaking, si elle risque de casser des applications, ou invoque /qa-luccasa-breaking-check."
argument-hint: '[<PR>] [--depth low|high]'
---

# qa-luccasa-breaking-check

Objectif : dire à l'auteur ou au relecteur d'une PR si elle peut casser une application de LuccaSA, et laquelle, avant le merge.

Lecture seule : ne rien modifier, ne rien publier. Le verdict s'affiche dans la conversation, en français.

Entrée : un numéro de PR, ou rien pour la branche courante (changements commités seulement). La profondeur vaut `low` si elle n'est pas donnée.

À lancer depuis un clone de lucca-front : l’extraction lit l’historique git du dépôt courant.

## Profondeur

Les deux profondeurs cherchent tous les signaux dans toute l'organisation. Elles diffèrent par le nombre de fichiers trouvés qui sont ouverts et classés, et par le soin du classement.

|                            | `low` (défaut)                                                 | `high`                                                                                                      |
| -------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Fichiers ouverts par terme | 60 premiers trouvés                                            | 300 premiers trouvés                                                                                        |
| Classement                 | Extraits, plus le fichier entier quand l'extrait ne suffit pas | Fichier entier, plus le CSS des applications qui projettent du contenu dans un composant dont le DOM change |
| Durée indicative           | ≈ 1 à 3 min                                                    | ≈ 5 à 15 min                                                                                                |

La recherche coûte ≈ 6,5 s par terme et par page de 100 résultats (limite GitHub : 10 recherches par minute, partagée avec tout autre usage de `gh`). Quand un terme est trouvé dans plus de fichiers que la profondeur n'en ouvre, la recherche est marquée incomplète : le verdict le dit et ne peut pas être vert.

## 1. Surface publique (≈ 3 s)

```bash
node .claude/skills/qa-luccasa-breaking-check/scripts/extract-surface.mjs [<PR>] --json > <scratchpad>/surface.json
```

Le script compare l'arbre de la base (merge-base) à celui de la PR et sort un signal par changement, avec les termes à chercher :

| `kind`                                             | Ce qui a changé                                                                                             |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `css-class-removed`, `css-var-removed`             | Classe ou variable CSS qui n'existe plus nulle part dans les SCSS de `packages/`                            |
| `css-layout-changed`                               | Propriété de mise en page (`display`, `flex`, `gap`, `margin`…) modifiée sur un sélecteur qui existait déjà |
| `dom-changed`                                      | Template : `<ng-content>` déplacé ou entouré, élément ou classe ajouté / retiré                             |
| `input-removed`, `output-removed`, `model-removed` | Membre public disparu (`detail` signale un nom ajouté en même temps : probable renommage)                   |
| `input-changed`, `model-changed`, `output-changed` | Devenu obligatoire, type, valeur par défaut ou `transform` changé                                           |
| `input-added`, `model-added`                       | Membre obligatoire ajouté à un composant existant                                                           |
| `selector-removed`, `selector-changed`             | Sélecteur de composant ou de directive retiré ou modifié                                                    |

S'il ne sort aucun signal : verdict 🟢 direct, sans recherche, en rappelant ce que le script ne couvre pas (voir « Limites »).

Avant l'étape 2, annoncer à l'utilisateur le nombre de termes et la durée estimée (nombre de termes × 6,5 s).

## 2. Recherche dans LuccaSA

```bash
node .claude/skills/qa-luccasa-breaking-check/scripts/search-usages.mjs --depth <depth> --json < <scratchpad>/surface.json > <scratchpad>/usages.json
```

Au-delà d'une quinzaine de termes, lancer la commande en arrière-plan (`run_in_background`) et attendre sa notification.

Le script exclut les dépôts du design system, la documentation, les changelogs et les lockfiles. Il ne garde que les fichiers où le terme apparaît comme un mot entier, et, pour une classe, seulement sous une forme de classe (`.x`, `class="… x"`, `[class.x]`). Il rend, par signal et par terme, les fichiers trouvés avec leurs lignes autour de chaque occurrence (`>` marque la ligne trouvée), le nombre total de fichiers trouvés par GitHub (`total`), et `incomplete: true` si tous n'ont pas pu être ouverts. Un signal sans terme à chercher (DOM modifié sans classe autour) porte `unsearchable: true` et rend aussi la recherche incomplète : il n'a pas été vérifié.

## 3. Classement de chaque usage

Classer chaque fichier en **cassé**, **à risque** ou **sans impact**, avec la raison en une ligne. Lire l'extrait ; s'il ne permet pas de trancher, lire le fichier entier (`gh api repos/<repo>/contents/<path>`). En `high`, toujours lire le fichier entier.

**Classe ou variable CSS supprimée**

- Utilisée dans un template, en CSS ou dans un sélecteur JS / e2e → cassé : le style ne s'applique plus, la variable reprend sa valeur initiale, le sélecteur ne trouve plus rien.
- Homonyme sans rapport (propriété TypeScript `this.viewTabs`, texte, commentaire) → sans impact.
- Copie figée du CSS dans le dépôt (fichier vendored) → à risque : cassera à la prochaine mise à jour de la copie.

**Input, output, model ou sélecteur**

- Vérifier que le membre est bien posé sur l'élément du composant : la recherche renvoie aussi des fichiers où le composant et le nom apparaissent sans lien.
- Supprimé, renommé, devenu obligatoire ou ajouté obligatoire et non fourni, sélecteur qui ne correspond plus → cassé (erreur de compilation ou composant non rendu).
- Pour un membre devenu ou ajouté obligatoire, ou dont la valeur par défaut change, les usages touchés sont ceux qui **ne le posent pas** : ils sont cherchés par le sélecteur seul (`lu-tag`), ce qui rend souvent la recherche incomplète.
- Un `model()` se lie aussi par son output `<nom>Change` : il est cherché sous les deux noms.
- `transform` retiré (`booleanAttribute`…) et attribut posé sans valeur (`<lu-x disabled>`) → cassé.
- Type changé et valeur passée incompatible → cassé ; compatible → sans impact.
- Valeur par défaut changée et input non fourni → à risque : le comportement change sans erreur.

**DOM d'un template**

- Sélecteur d'enfant direct (`>`, `:has(> …)`), de position (`:first-child`, `:nth-child`, `+`, `~`) ou JS qui parcourt `children` / `firstElementChild` à l'endroit modifié → cassé s'il visait l'élément déplacé, sinon sans impact.
- Sélecteur de descendant, recherche par texte (e2e) → sans impact.
- Application qui projette son propre contenu dans le composant modifié → à risque si son CSS cible ce contenu par sa position ; en `high`, lire son CSS pour trancher.

**Mise en page**

- CSS d'application qui surcharge les mêmes propriétés sur les mêmes éléments, ou qui dépend de leur alignement → à risque.
- Sinon → sans impact.

Ne jamais classer cassé sur la seule présence du terme : il faut pouvoir dire ce qui ne marchera plus.

## 4. Verdict

- 🔴 **Rouge** : au moins un usage cassé.
- 🟠 **Orange** : aucun usage cassé, mais au moins un usage à risque, ou une recherche incomplète (`incomplete`).
- 🟢 **Vert** : aucun usage cassé ni à risque, et recherche complète.

Format :

```
🟠 qa-luccasa-breaking-check — #<PR> <titre> (profondeur <depth>, <durée réelle>)
<une phrase : ce qui peut casser, où, ou pourquoi rien ne casse>

🔴 Cassé
- <Org/Dépôt> `<chemin>:<ligne>` — <signal> : <ce qui ne marchera plus>

🟠 À risque
- <Org/Dépôt> `<chemin>:<ligne>` — <signal> : <ce qu'il faut vérifier>

Sans impact : <N> fichiers (<raisons regroupées : sélecteurs de descendant, e2e par texte…>)
Limites : branches par défaut des dépôts indexés seulement ; <si incomplete : « terme » — <ouverts> fichiers classés sur <total> trouvés → relancer avec --depth high> ; <si unsearchable : « sujet » — rien à chercher, non vérifié>
```

Omettre les rubriques vides. Lier chaque fichier par son URL GitHub (`url` dans le JSON) plutôt que de recopier le chemin quand il est long.

## Limites

À rappeler dans le verdict quand elles comptent :

- La recherche de code GitHub ne voit que les branches par défaut des dépôts indexés, et ignore les fichiers de plus de 384 Ko.
- Non couverts par l'extraction : templates inline (`template:` dans le `.ts`), inputs à décorateur `@Input()`, exports TypeScript (types, tokens, fonctions), `id` du DOM, changements non commités de la branche locale.
- Non couverts non plus : les membres hérités d'une classe sans sélecteur (`AbstractDateComponent`…), dont le changement ne produit aucun signal, et la mise en page modifiée dans un mixin ou par une variable `--components-*` (seules les déclarations posées directement sur une classe sont comparées).
- Rien n'est vérifié visuellement dans les applications : un risque de mise en page reste à confirmer à l'œil.
