# calendar2 — Design Guidelines

> Sourced from [Prisme / ZeroHeight](https://prisme.lucca.io/94310e217/p/76c144)

# Design

**Mots-clés :**calendrier, jour, mois, année

**Des questions, commentaires ou retours ?**Laisser un commentaire sur Figma ou contactez-nous sur Slack :*#design-system-public*

## Anatomie

## Options

### Affichage des jours chômés

Une option permet d’activer un affichage différent des jours chômés dans le calendrier. Les jours chômés apparaissent sur fond hachuré, facilitant ainsi leur identification.

Cette option est désactivé par défaut mais peut être activée selon le contexte ou les besoins spécifiques de l’utilisateur.

### Affichage des jours des mois précédents et suivants

Une option permet d’afficher les jours des mois précédents et suivants dans le calendrier, afin de donner un aperçu complet. Les jours des mois adjacents apparaissent avec un style différent (couleur plus claire) pour indiquer qu’ils ne font pas partie du mois affiché.

Ces jours sont tout de même interactifs et permettent de sélectionner rapidement sans avoir à naviguer sur le mois suivant ou précédent.

## Cas d'usage

### DatePicker

Le Calendar est utilisé dans le composant DatePicker. Il permet de sélectionner un jour, un mois ou une année.

Pour en savoir plus, consulter la page dédiée au DatePicker.

### DateRangePicker

Le Calendar est utilisé dans le composant DateRangePicker. Dans ce contexte, deux Calendar sont affichés, permettant à l’utilisateur de sélectionner une période avec une date de début et une date de fin.

Pour en savoir plus, consulter la page dédiée au DateRangePicker.

### En tant que calendrier

Le Calendar peut aussi être utilisé pour afficher un calendrier sur 12 mois ou plus directement dans une interface. Cela permet à l’utilisateur de définir des périodes, des dates clés ou autre directement sur la calendrier.
