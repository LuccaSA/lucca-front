# numericbadge — Design Guidelines

**Sommaire**

- Design
  - Afficher un nombre
  - Cas d'usage
    - Dans la navigation
    - Dans les vues d'une FilterBar
    - Dans un bouton
  - Valeur à zéro
  - Couleur
- Content
  - Contenu et rédaction
    - Une valeur numérique seule
    - Pas de nombre sur un total
    - Un total dans un texte
    - Le signe « + »

> Sourced from [Prisme / ZeroHeight](https://prisme.lucca.io/94310e217/p/0548ef)

# Design

**Mots-clés :** badge, numérique, compteur, count, pastille, nombre, attention, alertes, actions à faire, à traiter.

**Des questions, commentaires ou retours ?** Laisser un commentaire sur Figma ou contactez-nous sur Slack : *#design-system-public*

## Afficher un nombre

| Ce que le nombre exprime | Ce que nous utilisons | Exemple |
| --- | --- | --- |
| Un nombre qui demande l'attention de l'utilisateur | NumericBadge | Vue « À traiter » d'une FilterBar |
| Le nombre d'objets qu'une action va traiter | NumericBadge | Bouton du Footer d'une sélection |
| Un nombre donné pour information | Un texte : les résultats d'une FilterBar, la Pagination d'un tableau, ou le nombre entre parenthèses à côté d'un titre | Format texte : « 12 utilisateurs », « Demandes (8) » |
| Des éléments masqués faute de place | Option « more » du groupe d'Avatar, ou Link personnalisé | « +6 » en fin de groupe d'avatars |

## Cas d'usage

### Dans la navigation

Dans la SideNavigation et l'HorizontalNavigation, le NumericBadge signale les actions à réaliser par l'utilisateur dans la page. Par exemple, il indique deux demandes à approuver dans l'entrée « Approbation ». Il sait ainsi où aller sans ouvrir chaque page.

Quand un NumericBadge apparaît dans la SideNavigation, l'utilisateur doit absolument le retrouver dans la page, avec la même valeur.

- **Don't** : Ne laissons pas une entrée de navigation sans NumericBadge quand une vue de sa page en porte un pour une action à réaliser.
- **Don't** : Ne laissons pas un NumericBadge dans la navigation sans son équivalent dans la page.

Une entrée de la SideNavigation peut renvoyer vers un autre logiciel, comme l'espace de Déploiement. Elle porte un NumericBadge quand les actions à y réaliser ont un effet sur le logiciel où se trouve l'utilisateur.

### Dans les vues d'une FilterBar

Dans les vues d'une FilterBar, le NumericBadge accompagne seulement une vue qui demande l'attention de l'utilisateur. C'est le cas d'une vue orientée action, comme « À traiter » ou « À déclarer », et d'une vue d'alertes.

Quand les vues séparent ce qui reste à faire de ce qui est déjà traité, comme « À faire » et « Effectuées », seule la première porte un NumericBadge. Sur la seconde, l'utilisateur n'a plus rien à faire, et la Pagination du tableau lui donne déjà le nombre d'objets. Une vue « Tous » n'en porte pas non plus : elle donne un nombre pour information.

- **Don't** : N'affichons pas de NumericBadge sur la vue de ce qui est déjà traité. Ici, « Effectuées » compte des tâches sur lesquelles l'utilisateur n'a plus rien à faire : seule « À faire » garde le sien.

Quand les vues suivent le cycle de vie d'une ressource, comme « Brouillon », « En cours » et « Clôturé », chaque vue doit porter un NumericBadge. Un statut, même le dernier, ne dit pas qu'il ne reste rien à faire : c'est à l'utilisateur d'en décider. Le NumericBadge compte alors tous les objets de la vue.

Quand les vues répartissent les objets selon le responsable de l'action, comme « Par vous » et « Par d'autres » dans l'ApprobationInbox, chaque vue porte un NumericBadge. L'utilisateur peut en effet agir aussi sur les demandes confiées à d'autres.

Le NumericBadge compte tous les objets de la vue. Un filtre appliqué par l'utilisateur ne change pas sa valeur (voir FilterBar).

### Dans un bouton

Dans un Button, le NumericBadge annonce le nombre d'objets que l'action va traiter.

Dans le bouton d'un Footer s'actualisant à la sélection de ressources, la valeur du NumericBadge suit chaque sélection, faite par l'utilisateur.

Si plusieurs actions sont possibles sur l'ensemble des ressources sélectionnées, affichons leur nombre en information supplémentaire plutôt que de répéter l'information via le NumericBadge de chaque bouton.

## Valeur à zéro

Par défaut, le NumericBadge **disparaît** quand sa valeur tombe à zéro. Affichons « 0 » seulement là où l'utilisateur vient vérifier qu'il ne lui reste rien à traiter, comme dans les vues de l'ApprobationInbox : le zéro le rassure. Le bouton du Footer d'une sélection fait aussi exception : il affiche « 0 » tant que rien n'est sélectionné.

Ce « 0 » évite à l'utilisateur de se demander s'il reste quelque chose à traiter. C'est le principe « Don't make me think », l'un de nos 10 principes Design.

- **Do** : Masquons le NumericBadge d'une entrée de navigation quand plus rien n'y attend l'utilisateur.
- **Don't** : N'affichons pas « 0 » dans une entrée de navigation.

## Couleur

Le NumericBadge porte la palette `product`. Dans les vues d'une FilterBar, seule la vue active la garde : les vues inactives passent en `neutral`, pour laisser ressortir la vue affichée.

Dans la SideNavigation, le NumericBadge prend la couleur Lucca pour rester visible. Le composant applique cette couleur : ne la remplaçons pas par `product`.

- **Do** : Gardons product sur la vue active et neutral sur les vues inactives d'un SegmentedControl
- **Don't** : N'appliquons pas product à toutes les vues même inactives d'un SegementedControl

# Content

## Contenu et rédaction

### Une valeur numérique seule

Le NumericBadge contient uniquement un nombre, sans unité ni libellé. Le composant qui l'accueille porte le sens.

* ✅ « Rédiger un message de relance » + `43`
* ❌ « Rédiger un message de relance » + `43 relances`

### Pas de nombre sur un total

Le NumericBadge affiche une seule valeur. N'y écrivons pas un nombre sur un total, comme « 4/5 ».

* ✅ « Approuver les demandes » + `4`
* ❌ « Approuver les demandes » + `4/5`

### Un total dans un texte

Dans une phrase ou dans les résultats d'une FilterBar, écrivons le total devant le nom. À côté d'un titre, plaçons-le entre parenthèses après le titre.

* ✅ 12 utilisateurs
* ✅ Demandes (8)

### Le signe « + »

Pour des éléments masqués, le signe « + » se colle au nombre.

* ✅ +6
* ❌ + 6

Pour le reste, suivons les guidelines Nombres et Règles de ponctuation, de typographie.
