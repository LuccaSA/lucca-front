# filterpills — Design Guidelines

> Sourced from [Prisme / ZeroHeight](https://prisme.lucca.io/94310e217/p/053be4)

# Design

**Mots-clés :**pilule, filtre, filtrage

**Des questions, commentaires ou retours ?**Laisser un commentaire sur Figma ou contactez-nous sur Slack :*#design-system-public*

## Anatomie

## Options

### Sélection simple et multiple

Dans une **sélection simple**, l’utilisateur choisit une seule option à la fois. En sélection multiple, plusieurs valeurs peuvent être sélectionnées simultanément.

Le champ de saisi et la liste des options ont chacun une hauteur maximale. Au delà de cette hauteur, des barres de défilement apparaissent. 

Comme pour le SelectMultiple, une option permet d'afficher un "Tout sélectionner" en haut du Popover permettant ainsi à l'utilisateur de sélectionner toutes les options en un clic.

Dans le cas d’une **sélection multiple**, la FilterPill indique “Label : Valeur” lorsqu’une seule valeur est sélectionnée. À partir de 2 valeurs sélectionnées, le label indique “X valeurs”.

### Sélection de dates et période

La sélection de date simple permet de choisir une date unique, comme une journée spécifique. La sélection de période offre la possibilité de définir une plage de dates, par exemple pour afficher des données entre deux moments précis.

De la même manière que pour une sélection simple, la FilterPill indique “Label : Valeur” lorsqu’une date est sélectionnée.

Dans le cas d'une sélection de période, il est possible de ne sélectionner qu'une date de début ou une date de fin. Dans ce cas, la FilterPill affiche soit « À partir du {JJ/MM/AAA} » ou « Jusqu'au {JJ/MM/AAAA} ».

### Choix booléen

Les FilterPills peuvent également représenter un choix booléen, équivalent à une case à cocher, pour activer ou désactiver un filtre spécifique. Ce type d’interaction est utile pour des options binaires, telles que “Afficher uniquement les éléments actifs” ou “Inclure les données archivées”.

### Valeur par défaut

Une FilterPill peut porter une valeur par défaut (option `defaultValue`) : celle que le filtre retrouve tant que l'utilisateur n'a rien choisi. L'option s'applique aux sélections simples et multiples, de date et de période.

Tant que la valeur par défaut est sélectionnée, la FilterPill l'affiche, sous la forme « Label : Valeur » ou « X valeurs » si elle regroupe plusieurs options. Elle garde en revanche l'apparence neutre d'un filtre vide et n'affiche pas de bouton Effacer. L'utilisateur voit ainsi que la page reste dans son état habituel et qu'il n'a appliqué aucun filtre.

Dès que l'utilisateur choisit une autre valeur, la FilterPill passe à l'état actif et le bouton Clear apparaît. Ce bouton **rétablit la valeur par défaut** : il ne vide jamais le filtre. Si l'utilisateur sélectionne lui-même à nouveau la valeur par défaut, la FilterPill redevient neutre.

Réservons cette option aux filtres qui ont une valeur de référence et ne doivent jamais rester vides. Quand l'utilisateur doit pouvoir vider le filtre, n'utilisons pas `defaultValue` et définissons plutôt une valeur initiale : la FilterPill s'affiche alors comme un filtre actif, et le bouton Clear la vide.

La valeur par défaut ne se combine pas avec « Tout sélectionner ». Quand une FilterPill propose cette option, elle passe à l'état actif dès qu'une option est sélectionnée, et le bouton Clear vide toujours la sélection.

### Tri et regroupement

Il est possible d’utiliser une FilterPill pour trier le contenu filtré. Dans ce cas, le label doit indiquer une valeur comme “Trier par”.

Il n’y a pas de champ de recherche dans le Popover.

Cette Pill doit systématiquement être placée en dernière position, juste avant le champ de recherche s'il y en a un, pour ne pas interférer avec le reste des filtres.

De la même manière, il est possible d’utiliser une FilterPill pour regrouper les données. Le Label doit indiquer une valeur comme “Grouper par”.

## Cas d'usage

Les FilterPills ne peuvent être utilisées en dehors du composant FilterBar. Ce composant permet de filtrer le contenu d’une interface pour en affiner les résultats.

# Content

## Contenu & rédaction

Le label décrit l’objet sur lequel porte le filtre. Il est écrit au singulier, même si une sélection multiple est possible.

Lorsqu’une valeur est sélectionnée, restez concis en répétant uniquement le label. Si plusieurs valeurs sont sélectionnées, utilisez le pluriel et enlevez la majuscule au label.

- **Do** : Le Label s'écrit toujours au singulier.
- **Don't** : N'écrivons jamais le Label au pluriel, même s'il est possible de sélectionner plusieurs options.
- **Do** : Utilisons le pluriel si plusieurs options sont sélectionnées.
- **Don't** : Ne gardons pas le même Label lorsqu'une ou plusieurs valeurs sont sélectionnées.
