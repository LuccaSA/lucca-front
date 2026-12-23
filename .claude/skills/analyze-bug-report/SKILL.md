---
name: analyze-bug-report
description: 'Produit une analyse des bugs de Lucca Front sur une période donnée (trimestre, mois…) en croisant deux populations : les issues de type `Bug` (demande) et les PR labellisées FIX (livraison) — volumes ouverts/traités/restants, criticité, sujets et comparatif trimestriel.'
---

Ce skill génère une analyse quantitative des bugs du dépôt `LuccaSA/lucca-front` sur une **période** (par défaut un trimestre). Il **croise deux populations**, à analyser toutes les deux :

- **Demande — issues de type `Bug`** (type d'issue natif GitHub) : les bugs *remontés*. Servent aux volumes ouverts/restants et à la criticité.
- **Livraison — PR labellisées `:bookmark::bug: FIX`** : les correctifs *livrés*. Servent au volume de fix et aux sujets.

Les deux vues **ne coïncident pas** (beaucoup de PR FIX n'ont pas d'issue, et inversement) : toujours les présenter côte à côte, ne jamais les additionner, et commenter l'écart.

Tous les compteurs viennent du script, à lancer depuis la racine du repo avec `gh` authentifié :

```bash
B=.claude/skills/analyze-bug-report/scripts/bug-report.sh
```

Il met en cache, pour la journée, la classification des PR (un appel d'API par PR) : chaque commande la réutilise. Un échec d'API l'interrompt au lieu de produire un compteur faux.

## Période

`bash $B quarter Q3 2026` donne `RANGE` et `PREV` (le trimestre précédent, passage d'année compris). Pour une autre période, écrire la plage `AAAA-MM-JJ..AAAA-MM-JJ` et la précédente de même durée.

Dans le rapport, nommer les trimestres **Q1 à Q4** (`Q3 2026`), jamais T1 à T4, y compris dans les titres, tableaux et graphiques.

## Ce que le script exclut des PR FIX

Les deux exclusions s'appliquent à **tous** les compteurs et listes de PR FIX (volumes, criticité, sujets, comparatif). Les mentionner dans le rapport avec leur nombre.

- **Ajouts d'icônes** : titres `[icons]`/`[icon]` sans le mot `fix`. Ils portent le label FIX pour partir dans une release de fix, mais ne corrigent rien.
- **PR hors bug** : outillage, skills, stylelint, tests/e2e, stories et pages QA, release/sync. Les correctifs de **schematics** restent comptés (ce sont des migrations livrées aux équipes produit), sauf quand la PR ne touche que leurs tests. Un titre « fix X + story » ou « + QA » reste un correctif.

`bash $B excluded merged:$RANGE merged` liste les PR hors bug : la relire, un mot-clé d'outillage peut se cacher dans un vrai correctif (`story` dans « history » a déjà capté deux correctifs). Un faux positif est un motif à corriger dans `classify_titles`.

## Labels

Vérifier d'abord que les labels n'ont pas changé : `gh label list --repo LuccaSA/lucca-front --limit 200`.

- **Criticité** : uniquement `🔴 P0 - Urgent` (release au plus vite), `🟠 P1 - Important` (prochaine release de fix), `🟡 P2 - Subsidiary` (faible priorité), et **non trié** (aucun des trois). Ne pas utiliser `Severity HIGH`/`Severity MEDIUM`, ni inférer un bug depuis ces labels : le bug, c'est le type `Bug`.
- **Sujets** : ne pas se fier aux labels de sujet (`📦 Date`, `📦 Selects`, `🧩 Rich text input`, `👥 …`), appliqués de façon incohérente. Les sujets se mesurent sur le code corrigé (§5) ; ces labels ne sont au mieux qu'un indice.

## Méthode

### 1 à 3. Volumes, bugs traités, bugs restants

```bash
bash $B volumes $RANGE
```

- `issues_opened` : bugs remontés sur la période ; `issues_closed` : bugs traités ; `issues_still_open` : bugs de la période encore ouverts ; `issues_backlog_now` : arriéré total, toutes périodes.
- `fix_prs_created` / `fix_prs_merged` : PR FIX ouvertes et livrées, avec le brut, les icônes et les PR hors bug retirées, et le `net` à retenir.

Commenter l'écart issues ↔ PR : le nombre de PR FIX dépasse en général largement celui des issues `Bug`.

### 4. Criticité

```bash
bash $B criticality $RANGE
```

La criticité n'est portée que par les issues ; les PR FIX n'ont presque jamais de priorité. Comme l'essentiel des correctifs passe par des PR sans issue, elle ne décrit qu'une **fraction** du travail : le dire explicitement (« la criticité n'est renseignée que sur N issues, soit ~X % du travail de correction ; les M PR FIX sont sans criticité »). Compter les **non triés** à part pour ne pas les masquer.

### 5. Sujets générant le plus de bugs

Trois angles, à partir des PR FIX mergées nettes :

- **A. Par composant corrigé** (le plus fiable) : `bash $B components $RANGE`. Une PR compte une fois par composant, les dossiers SCSS (`multiSelect`) et Angular (`multi-select`) d'un même composant sont fusionnés, et les conteneurs `forms/`, `date2/`, `date/` sont détaillés par sous-composant. Sans `gh`, depuis un clone : `bash $B components-git <repo> <début> <fin>`, moins fiable car il dépend des conventions de message.
- **B. Par scope du titre** (complément rapide) : `bash $B scopes $RANGE`. Un fix peut toucher plusieurs composants : le total dépasse le nombre de PR, le préciser. Si A et B divergent, le dossier modifié prime.
- **C. Par type de bug** : `bash $B types $RANGE`. Une PR = une catégorie, par heuristique sur le titre, puis reclassement d'après les fichiers modifiés pour la catégorie par défaut (« Comportement / logique ») et les schematics. Il sort toutes les catégories, puis les sous-types de « Correction graphique / visuelle » et de « Comportement / logique ». Une PR en « Autre logique » signale un motif à ajouter dans `subl`. Toujours signaler que le classement est approximatif.

**Tag équipe** de chaque type : `[UI]` (HTML/CSS/design, label `👥 UI`) pour le graphique et l'accessibilité ; `[Front]` (Angular/logique, label `👥 Front`) pour tout le reste.

### 6. Comparatif avec la période précédente

Relancer `volumes` (et au besoin `criticality`) sur `$PREV`. Ces chiffres alimentent **la table de synthèse** en tête de rapport : pas de section « comparatif » séparée. Calculer la variation de chaque indicateur. Un solde net positif (ouverts > traités) signifie que l'arriéré grossit.

## Vérifications

- La somme par criticité ou par sujet peut dépasser le total (plusieurs labels, plusieurs composants) ou lui être inférieure (issues non labellisées) : le préciser.
- Les compteurs évoluent : donner la date d'extraction.

## Format de sortie attendu

Un rapport Markdown concis :

```markdown
# Analyse des bugs — <Période> (<RANGE>)

## Synthèse (période vs période précédente)

| Population | Indicateur | Période | Précédente | Δ |
|---|---|---|---|---|
| Demande (issues `type:Bug`) | Issues entrantes | N | N₋₁ | ±Δ (±%) |
| Demande | Issues traitées | N | N₋₁ | ±Δ (±%) |
| Demande | Solde net (entrantes − traitées) | ±N | ±N₋₁ | ±Δ |
| Livraison (PR `:bookmark::bug: FIX`) | PR mergées | M | M₋₁ | ±Δ (±%) |

> Δ : différentiel brut (absolu + %), `=` si stable, `—` si non applicable. Ne pas qualifier une évolution de « favorable » / « défavorable » : présenter le chiffre et nuancer dans le texte (ex. une baisse des traitées qui suit une baisse des entrantes).
> Les autres indicateurs (bugs restants, arriéré total, taux de résorption, écart demande ↔ livraison, couverture de la criticité, PR exclues) sont commentés dans le texte, hors table.

## Criticité (couverture partielle : les PR FIX n'ont pas de priorité)
| Niveau | Issues `type:Bug` | PR FIX (mergées) |
|---|---|---|
| 🔴 P0 - Urgent | … | … |
| 🟠 P1 - Important | … | … |
| 🟡 P2 - Subsidiary | … | … |
| Sans priorité / non trié | … | … |
| **Total** | N | M |

- **Couverture** : criticité connue sur N issues, soit ~X % des N+M correctifs.

## Sujets les plus touchés (à partir des PR FIX)

### Par composant corrigé
| Composant | Fix livrés |
|---|---|
| core-select | … |
| forms/rich-text-input | … |

### Par type de bug *(classement heuristique par titre et fichiers, une PR = une catégorie)*
*Tag `[UI]` = HTML/CSS/design · `[Front]` = Angular/logique. Trois tableaux triés par volume décroissant.*

#### Correction graphique / visuelle [UI] — N PR
| Sous-type | PR FIX |
|---|---|
| … | … |

#### Comportement / logique [Front] — N PR
| Sous-type | PR FIX |
|---|---|
| … | … |

#### Autres types — N PR
| Type | Tag | PR FIX |
|---|---|---|
| Accessibilité | [UI] | … |
| … | [Front] | … |

## Points saillants
- Composant(s) dominant(s), tendance de l'arriéré vs période précédente, bugs P0, etc.
```

Toujours rappeler que l'analyse croise **deux populations** jamais additionnées, que les **sujets** viennent des composants corrigés (pas des labels), et la date d'extraction.
