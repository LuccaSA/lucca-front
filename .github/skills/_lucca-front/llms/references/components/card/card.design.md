# card — Design Guidelines

> Sourced from [Prisme / ZeroHeight](https://prisme.lucca.io/94310e217/p/22dd79)

# Design

**Mots-clés :**carte, fiche, tuile, conteneur, ressource

**Des questions, commentaires ou retours ?**Laissez un commentaire sur Figma ou écrivez-nous sur Slack :*#design-system-public*

## Cas d'usage

Les cas d’usage déterminent la configuration de la Card : isolée pour la navigation vers une sous-fonctionnalité ou groupée dans un CardWrapper pour naviguer dans une ressource.

### Navigation vers une sous-fonctionnalité

Nous utilisons la Card pour orienter l'utilisateur vers des sous-fonctionnalités quand la SideNavigation atteint ses limites.

Dans ce contexte, nous disposons les Cards **sans CardWrapper** : chaque Card mène à une destination distincte, et non à une ressource comparable.

- **Don't** : N’utilisons pas la CardWrapper lorsque la Card est utilisé pour naviguer dans une sous-fonctionnalité.
- **Don't** : N’utilisons pas les cards pour accédez à des fonctionnalités récurrentes ou pour compléter une page qui a déjà une HorizontalNavigation.

### Parcourir un catalogue de ressources

Nous utilisons la Card pour lister des ressources comparables entre elles. Dans ce cas d’usage, elles sont regroupées dans un **CardWrapper** qui possède deux types de formats : `grid` et `stack`.

#### Affichage en grille (`grid`)

Utilisons le type `grid` lorsque l’utilisateur à besoin de parcourir un catalogue de ressources. Dans ce type, les Cards se répartissent sur plusieurs colonnes et passent à la ligne selon la largeur disponible.

**Hauteur homogène**

Les Cards d'une même ligne doivent avoir la même hauteur. Nous prenons systématiquement la hauteur de la carte la plus grande, ou une hauteur fixe définie.

- **Don't** : Ne laissons pas une Card dépasser ses voisines.

#### Affichage en liste (`stack`)

Pour afficher une liste de ressource, utilisons le type `stack`. C’est une colonne unique dans laquelle chaque Card occupe toute la largeur. Dans cette affichage, il est possible d’afficher à la fin de la liste, un bouton pour ajouter une ressource supplémentaire.

## Options

### Bubble icon

L’utilisation d’une Bubble Icon est pertinente uniquement quand plusieurs Cards de natures différentes cohabitent. Une même icône répétée sur toutes les Cards d'une liste n'apporte rien.

- **Do** : Différencions les Bubbles Icon entre les cards.
- **Don't** : Ne répétons pas la même Bubble Icon entre les cards.

## Comportement

### Interactivité

La Card est un élément de navigation : le clic redirige l’utilisateur vers une nouvelle page ou une Dialog. Toute la surface de la Card déclenche cette navigation. L'usage d'une icône ou d'un bouton pour appuyer cette interaction est à proscrire : ces cibles réduites nuisent à la [loi de Fitts](https://blocnotes.iergo.fr/breve/motsetphrases/loi-de-fitts/).

Au survol, la Card s'agrandit légèrement pour simuler son élévation. Elle ne se superpose jamais à une autre Card et ne déplace aucune voisine.

- **Do** : Rendons toute la surface de la Card cliquable
- **Don't** : N’ajoutons pas de chevron ou de bouton sur les cards.

# Content

## Contenu et rédaction

* Le titre nomme la ressource. Une phrase, sans point final.
* Le sous-titre apporte une information neuve : statut, date, auteur.
* Suivez les règles de rédaction Prisme pour la ponctuation, les dates et les nombres.
