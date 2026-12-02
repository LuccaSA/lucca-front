# data-table — Design Guidelines

**Sommaire**

- Design
  - Anatomie
  - Options
    - Lignes sélectionnables
    - Lignes éditables
    - Colonnes obligatoires
    - Arborescence
    - Regroupement
    - Liens de redirection
    - Bordures sur les cellules
    - Actions rapides
  - Comportement
    - Pagination
    - EmptyState
    - Erreurs et alertes
    - Affichage en plein écran
  - Règles d’utilisation
    - Alignements des en-têtes
    - Double ligne dans une cellule
  - Contenu et rédaction
    - Intitulé des en-têtes
    - Noms et prénoms
    - Emphase
    - Valeurs manquantes
- Content
  - Contenu & rédaction

> Sourced from [Prisme / ZeroHeight](https://prisme.lucca.io/94310e217/p/4263a5)

# Design

**Mots-clés :**tableau, données

**Des questions, commentaires ou retours ?**Laisser un commentaire sur Figma ou contactez-nous sur Slack :*#design-system-public*

## Anatomie

## Options

### Lignes sélectionnables

Si le parcours utilisateur permet des actions groupées, une case cocher s’affiche en début de ligne pour permettre à l’utilisateur de sélectionner les lignes souhaitées.

Dans un tableau avec pagination, la sélection est conservée lorsque l’utilisateur navigue entre les pages.

### Lignes éditables

Des champs de formulaire (Textfield, Select, DatePicker, etc.) peuvent se trouver dans le tableau. L’utilisateur peut alors directement saisir quelque chose pour compléter le tableau.

### Colonnes obligatoires

L'indication de champ obligatoire se matérialise par un astérisque (*) placé dans la cellule d’en-tête de la colonne, à droite du libellé.

### Arborescence

Il est possible de regrouper des données au sein d’un tableau. Pour cela, une ligne parent permet d’afficher ou masquer toutes les données qu’il contient. Cette ligne parent peut contenir d’autres informations comme des totaux.

### Regroupement

Pour faciliter la lecture d’un tableau, il est possible de regrouper certaines lignes. Si c’est le cas, alors une ligne ne peut pas vivre seule, en dehors d’un groupe.

### Liens de redirection

Certaines données peuvent être des liens de redirection, notamment lorsque une des propriétés mentionne une ressource présente sur une autre interface.

### Bordures sur les cellules

Cette option renforce la séparation entre chaque cellule, offrant une lecture précise des données. Elle est recommandée pour les tableaux avec des informations denses comme les rapports.

Il est possible d’appliquer des bordures uniquement sur certaines zones du tableau pour mettre en évidence des regroupements de colonnes. Cette approche est utile pour souligner des relations ou des catégories dans les données.

### Actions rapides

Des actions rapides en bout de ligne permettent aux utilisateurs d’effectuer des tâches directement liées aux données affichées, sans quitter le contexte du tableau.

## Comportement

### Pagination

La pagination divise les données du tableau en pages distinctes. Elle indique le nombre total de résultats ainsi que le nombre de pages tout en permettant de naviguer entre la précédente et la suivante. Le composant de pagination est toujours placé en bas de la table de données.

Lorsqu’il n’y a qu’une seule page, il ne faut pas afficher la pagination.

Si des filtres sont appliqués sur le contenu du tableau, ils restent appliqués même lorsque l’utilisateur navigue de page en page.

Dans un tableau avec des lignes sélectionnables, si des lignes sont sélectionnées, la sélection est conservée lorsque l’utilisateur navigue entre les pages.

### EmptyState

Si un tableau est vide, il faut utiliser le composant EmptyStateSection. Il indique à l’utilisateur qu’aucune donnée n’existe.

Dans le cas où l’utilisateur filtre le tableau, le composant EmptyStateSection doit être utilisé à l’intérieur du tableau. Cela permet de garder le contexte, avec notamment l’affichage des entêtes de colonne.

### Erreurs et alertes

Une ligne du tableau peut contenir des erreurs ou des alertes. Elles sont affichées sous la forme d’un CalloutPopover de taille `XS`, dans une colonne dédiée. Il indique le nombre de messages, et son Popover en détaille le contenu. La colonne d’alerte se place toujours en 1re position, avec le libellé « Alerte ».

#### Colonne d'alerte

Le DataTable sert à consulter, analyser ou modifier des données. La colonne d'alerte se place donc en 1re position, après la poignée de déplacement ou case à cocher si le tableau en a.

La colonne d'alerte porte le libellé « Alerte » et s’affiche en permanence dès que le tableau peut porter des erreurs ou des alertes. Elle garde une largeur fixe et reste vide quand la ligne n'a rien à signaler.

- **Do** : Plaçons la colonne d'alerte en 1re position, avec le libellé « Alerte ».

#### Erreur ou alerte

Nous affichons un CalloutPopover `critical` pour une erreur bloquante, que l'utilisateur doit corriger pour poursuivre.

Nous affichons un CalloutPopover `warning` pour une alerte, qui ne bloque pas l'utilisateur s'il souhaite poursuivre.

#### Priorité

Quand une erreur bloquante coexiste avec une alerte, le CalloutPopover `critical` s'affiche seul. Nous listons dans ce cas uniquement les erreurs bloquantes.

Les signaux reflètent la dernière vérification des données. Selon l'écran, elle a lieu dès la correction ou quand l'utilisateur relance l'analyse.

Lorsque des corrections sont effectuées et que le tableau est mis à jour : 

* le nombre d’erreur ou d’alerte affiché se met à jour,
* après la dernière erreur bloquante, le CalloutPopover `warning` remplace celui en `critical` si besoin,
* une fois toutes les erreurs ou alertes traitées, la cellule redevient vide.

- **Do** : Affichons uniquement le CalloutPopover Erreur tant qu'une erreur bloquante subsiste.
- **Don't** : N'affichons pas deux CalloutPopovers côte à côte sur une même ligne.

#### Tableau en édition

Le champ concerné passe en état `error` ou `warning`, sans message dans la cellule. Le détail reste dans le CalloutPopover de la ligne. L'utilisateur trouve ainsi la ligne d'un coup d'œil, puis le champ, même quand celui-ci se trouve en fin de ligne.

Les erreurs se déclenchent comme dans un formulaire : au `blur` pour une saisie effacée ou un format non respecté, et à la soumission pour toutes les autres. Le détail de ces règles se trouve dans la guideline Gestion des erreurs.

### Affichage en plein écran

Il est possible d’afficher le tableau en plein écran pour immerger l’utilisateur et lui permettre de travailler avec une meilleure visibilité sur l’ensemble du tableau.

## **Règles d’utilisation**

### Alignements des en-têtes

- **Do** : Alignons le texte multi-lignes des cellules d’en-tête par le bas pour faciliter la lecture. Centrons le contenu d’un en-tête regroupant plusieurs colonnes, quel que soit le nombre de colonnes concernées.
- **Don't** : N’alignons pas les textes multi-lignes par le haut.

### Double ligne dans une cellule

Limitons l'utilisation des doubles lignes, envisageons-les comme une solution d'appoint.

#### Pourquoi limiter l’utilisation de double ligne ?

* Les doubles lignes augmentent la hauteur des lignes. Elles compliquent la lecture du tableau.
* Elles peuvent donner des informations limitant le recours au tri et au filtrage.
* Le tableau perd en clarté et en concision.

#### La double ligne est permise pour ces seuls cas :

* Faible volume de données,
* Contraintes extrêmes d'espace horizontal,
* Devise,
* Double ligne intégrée à un composant comme le contact badge.

**Pour les autres cas suivants**, veiller à ce que la donnée soit affichée dans des colonnes distinctes. Maintenons lisibilité et interactivité :

* indication d'action, 
* étape de workflow, statut,
* donnée dynamique (qui change fréquemment ou en temps réel).

## Contenu et rédaction

### **Intitulé des en-têtes**

L’intitulé des en-tête doit toujours être au singulier.

### **Noms et prénoms**

Pour faciliter la lecture d’un tableau, il est conseillé de toujours appliquer le format “Nom Prénom” pour citer des utilisateurs dans un tableau.

### Emphase

Le contenu de certaines colonnes peut être mis en avant en utilisant une graisse typographique plus importante. L’emphase ne doit être appliquée que sur une colonne pour ne pas perturber la lisibilité.

L’utilisation de la couleur peut-être une bonne solution pour appuyer une information, comme une somme négative ou positive.

### **Valeurs manquantes**

L’absence de donnée doit être matérialisée par un tiret demi-cadratin (–). Afin que les lecteurs d'écrans restituent correctement l'absence de données, il est conseillé d'appliquer le tiret via le code HTML suivant : `<span aria-hidden="true" data-content-before="–"></span>.`

# Content

## Contenu & rédaction

* L’intitulé des en-tête doit toujours être au **singulier**.
* Utilisons le format “**Nom Prénom**” pour citer des utilisateurs dans un tableau.
* Le contenu de certaines colonnes peut être mis en avant en utilisant une graisse typographique plus importante.
* L’utilisation de la couleur peut-être une bonne solution pour appuyer une information, comme une somme négative ou positive.
* L’absence de donnée doit être matérialisée par un **tiret demi-cadratin (–)**. Afin que les lecteurs d'écrans restituent correctement l'absence de données, il est conseillé d'appliquer le tiret via le code HTML suivant : `<span aria-hidden="true" data-content-before="–"></span>`.
