# Vues, filtres et navigation dans une page

# Content

## Principes généraux

Une vue et un affichage prennent tous les deux la forme d'un SegmentedControl, mais ils ne font pas la même chose :

* **une vue** détermine quelles données sont affichées ;
* **un affichage** présente le même jeu de données sous une autre forme.

## Vues

Une vue filtre le jeu de données pour n'en garder qu'une partie.

### Vues dans une FilterBar

Dans une FilterBar, nous plaçons les vues à gauche, séparées des filtres par un Divider. Elles utilisent l'usage « filtres » du SegmentedControl (`lu-segmented-control`).

Nous distinguons deux types de vues : les vues par défaut, proposées à tous les utilisateurs, et les vues personnalisées, que l'utilisateur enregistre lui-même.

En plus des vues, l'utilisateur peut affiner les résultats avec des FilterPills (Select, Date, Period, etc.). Quand il passe d'une vue à l'autre, les filtres actifs ne sont pas réinitialisés : ils se cumulent avec la vue sélectionnée.

#### Vue par défaut

Une vue par défaut expose les valeurs d'un filtre important dans le contexte, par exemple le statut d'une demande avec « En cours » et « Terminées ». Plutôt que de ranger ce filtre dans une FilterPill, nous le plaçons dans le SegmentedControl : l'utilisateur le voit d'emblée et en change la valeur en un clic. Ce filtre n'est donc pas doublé par une FilterPill.

Quand une vue regroupe l'ensemble du jeu de données, par exemple « Tous » ou « Tous les collaborateurs », nous la plaçons en première position, avant les vues qui en restreignent le contenu. C'est aussi la vue sélectionnée à l'ouverture de la page.

Les vues par défaut sont communes à tous les utilisateurs. Chacun peut ajuster les filtres qui s'y appliquent : ces ajustements restent personnels et ne modifient pas la vue des autres utilisateurs.

#### Nom des vues par défaut

Le nom d’une vue par défaut désigne une partie du jeu de données. Il s’accorde en genre et en nombre avec l’objet listé : « Tous », « Approuvés », « Clos » pour des achats par exemple. Le label d’une FilterPill, lui, nomme le critère filtré : il reste au singulier.

Quand l'utilisateur applique des filtres sur une vue par défaut, il peut en faire une nouvelle vue. Le bouton « Enregistrer en tant que nouvelle vue » apparaît dès que l'utilisateur modifie un filtre.

Au clic, tous les filtres actifs sont repris tels quels dans la nouvelle vue, y compris les FilterPills sur leur valeur par défaut, pour que l'utilisateur voie que ces filtres sont pris en compte. Une Dialog s'ouvre avec le focus placé dans le Textfield : l'utilisateur saisit directement le nom de sa vue. Une fois validée, l’utilisateur est redirigé vers la nouvelle vue.

#### Vue personnalisée

Une vue personnalisée enregistre une combinaison de filtres définie par l'utilisateur. Elle répond aux filtrages récurrents : l'utilisateur retrouve sa configuration sans la recomposer à chaque visite, et la met à jour quand son besoin évolue. Cette fonctionnalité n'est pas obligatoire : c'est un choix design et produit, qui ne s'applique pas systématiquement dès qu'une interface comporte une FilterBar.

Quand une vue personnalisée est sélectionnée, la FilterBar affiche uniquement les FilterPills des filtres actifs dans cette vue. Les autres filtres restent accessibles depuis le bouton d'ajout de filtres, si besoin.

Les FilterPills enregistrées dans la vue s'affichent comme des filtres actifs, avec leur valeur initiale : le bouton Clear les vide, ce qui modifie la vue.

Dès que l'utilisateur modifie les filtres d'une vue personnalisée, un bouton « Enregistrer la vue » apparaît. Il propose deux options :

* **Enregistrer les modifications** met à jour la vue en remplaçant son ancienne configuration. Le bouton disparaît ensuite.
* **Enregistrer en tant que nouvelle vue** crée une nouvelle vue à partir des modifications, sans toucher à la vue actuelle. Le parcours est le même que depuis une vue par défaut.

Pour renommer ou supprimer une vue personnalisée, l'utilisateur passe par un menu contextuel, à côté du nom de la vue dans le SegmentedControl.

Pour renommer une vue, une Dialog s'ouvre avec un seul champ. Le focus y est placé et le nom actuel est sélectionné : l'utilisateur tape directement le nouveau nom.

Supprimer une vue est une action critique : une Dialog de confirmation la précède pour éviter toute perte accidentelle. Une fois la vue supprimée, l'utilisateur est redirigé vers la vue par défaut.

#### Nombre de vues personnalisées

Avec des vues personnalisées, au-delà de 5 vues, le SegmentedControl laisse place à un Select. Le menu contextuel de chaque vue n'est alors accessible que depuis la liste du Select.

Pour garder une interface lisible et performante, nous pouvons limiter le nombre de vues personnalisées par utilisateur. Quand la limite est atteinte :

* l'option « Créer une nouvelle vue » est désactivée ;
* une Tooltip, au survol de l'option, indique la limite et invite l'utilisateur à supprimer ou modifier une vue personnalisée existante.

### **Vues en dehors d'une FilterBar**

Une vue peut aussi s'afficher en dehors d'une FilterBar. Dans un formulaire multilingue, par exemple, un SegmentedControl placé à droite du titre du fieldset ou dans l'entête d'une Dialog fait passer d'une langue à l'autre : chaque langue est une vue du formulaire.

## **Affichages**

Un affichage présente le même jeu de données sous une autre forme.

### **Affichages dans une FilterBar**

Nous plaçons le SegmentedControl des affichages à droite de la FilterBar.

Changer d'affichage ne modifie que la présentation. Les données restent les mêmes : la vue sélectionnée et les FilterPills actives continuent de s'appliquer quel que soit l'affichage choisi. L'utilisateur passe ainsi d'un affichage à l'autre sans perdre le fil de sa recherche.

### **Affichages en dehors d'une FilterBar**

Un affichage ne s'accompagne pas toujours de filtres : l'interface peut proposer seulement plusieurs façons de présenter le même contenu. Nous plaçons alors le SegmentedControl à droite, en face du titre de la section.

### **Plusieurs réglages d'affichage**

Quand un seul réglage est possible, par exemple liste ou vignettes, un SegmentedControl suffit. Quand l'utilisateur peut régler plusieurs aspects de la présentation, nous les regroupons derrière un bouton « Affichage », placé à droite, qui ouvre un panneau. Tous ces réglages ne changent que le rendu, jamais les données.

### **Actions sur les éléments**

D'un affichage à l'autre, chaque élément propose les mêmes actions, et une même action mène au même endroit. Par exemple, si un clic sur une ligne ouvre la fiche d'un collaborateur en liste, un clic sur sa vignette ouvre aussi sa fiche, et non un panneau de résumé. Sans cette cohérence, l'utilisateur ne sait plus ce que déclenche son clic et doit réapprendre l'écran à chaque changement d'affichage.

### **Un affichage n'est pas une action**

Le SegmentedControl des affichages sert uniquement à changer de présentation. Ne l'utilisons pas pour agir sur le contenu, par exemple pour déplier ou replier toutes les lignes d'un tableau. Un SegmentedControl indique l'affichage en cours parmi ceux disponibles : il ne sert pas à exécuter une commande.
