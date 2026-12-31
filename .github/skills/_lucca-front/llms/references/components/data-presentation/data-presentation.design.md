# data-presentation — Design Guidelines

> Sourced from [Prisme / ZeroHeight](https://prisme.lucca.io/94310e217/p/02bfb1)

# Design

**Des questions, commentaires ou retours ?**Laisser un commentaire sur Figma ou contactez-nous sur Slack :*#design-system-public*

## Anatomie

## Quand l'utiliser

DataPresentation affiche une donnée en lecture seule, là où l’utilisateur ne peut pas la modifier.

Nous l’utilisons dans les pages de consultation dont les modifications passent par une Dialog, comme le prévoit le pattern « Cycle de vie d'une ressource ». Par exemple, la fiche d’un collaborateur affiche son adresse en DataPresentation, et le bouton « Modifier » ouvre une Dialog avec les champs de l’adresse.

| Situation | Ce que nous utilisons |
| --- | --- |
| Les données se lisent dans la page et se modifient dans une Dialog. | DataPresentation |
| Le formulaire passe de la lecture à l’édition sur place, avec un bouton. | Des champs en mode `presentation` |
| Dans un formulaire en édition, une donnée ne peut pas être modifiée. | Un champ `readonly` ou `disabled` |

DataPresentation et le mode `presentation` ont le même rendu : ce qui les distingue, c’est l’endroit où la donnée se modifie. La page Modes d'affichage détaille tous les cas.

## Règles d'utilisation

L'utilisateur passe sans cesse de la consultation à la modification. Pour qu'il retrouve ses repères d'un écran à l'autre, la page reprend la structure du formulaire qui saisit les données.

**Un bloc de données correspond à une Dialog de modification.** Son bouton « Modifier » ouvre une Dialog qui contient les champs de ce bloc, et seulement eux. Ce qui se modifie ensemble s'affiche donc ensemble. Seul le contenant du bloc change, selon que les données s'affichent en pleine page ou dans une Dialog.

### En pleine page

Une ressource consultée en pleine page se découpe en sections qui reflètent la structure de son parcours de création.

| Dans le parcours de création | Dans la page de consultation |
| --- | --- |
| Une étape du formulaire | Une section, avec son titre et son bouton « Modifier ». |
| Un Fieldset | Un groupe de données, avec le même titre. |

Chaque section affiche ses données dans une Box blanche. Le titre et le bouton « Modifier » se placent en dehors de la Box, dans l'en-tête de la section.

Lorsque la ressource compte plusieurs blocs qui se modifient séparément, chacun forme sa propre section, avec sa Box et son bouton.

### Dans une Dialog avec un formulaire

Un formulaire peut afficher en lecture des données qui se modifient à part. Ces données s'affichent dans un cadre bordé, sur fond blanc, qui porte à l'intérieur son titre et son bouton « Modifier ».

Le bouton « Modifier » ouvre une Dialog empilée. À sa fermeture, l'utilisateur retrouve le formulaire principal tel qu'il l'avait laissé.

### Les groupes de données

Dans les deux contextes, les données d'un bloc se regroupent comme les champs dans les Fieldsets du formulaire : chaque groupe représente un Fieldset et porte le même titre. Deux groupes sont séparés par un Divider, comme dans le formulaire.

Le premier groupe peut se passer de titre : il porte le sujet du bloc, et un titre ne ferait que le répéter ou rester générique (« Informations générales »). Les groupes suivants ont tous un titre, d'un ou deux mots-clés, comme un titre de Fieldset.

### Une grille de deux colonnes

Les DataPresentation se placent sur une grille, portée par le composant Grid (`lu-grid`) avec ses réglages par défaut : 12 colonnes, et 12 d'espacement entre les lignes comme entre les colonnes.

Nous affichons deux données par ligne, comme le formulaire, qui n’affiche jamais plus de deux champs par ligne. Chaque donnée occupe la moitié de la grille. Le regard ne parcourt que deux colonnes, et chacune est assez large pour afficher une valeur sans la tronquer.

Une donnée occupe toute la ligne lorsque son champ occupe toute la largeur du formulaire (Textarea, RichTextfield, SelectMultiple), ou lorsque sa valeur est longue.

Les données suivent l'ordre des champs, et la grille se lit ligne par ligne, de gauche à droite. Deux champs voisins dans le formulaire, comme un code postal et une ville, restent voisins dans la page.

- **Do** : Plaçons deux données par ligne, dans l'ordre et selon les voisinages du formulaire.
- **Don't** : N'empilons pas toutes les données sur une seule colonne quand la page est large.
- **Don't** : N'alignons pas trois données ou plus sur une même ligne.

## Contenu et rédaction

Le libellé reprend mot pour mot celui du champ de formulaire. L'utilisateur reconnaît ainsi la donnée quand il ouvre la Dialog de modification. La valeur s'affiche telle qu'elle a été saisie, avec les formats de date, de nombre et de devise habituels.

### Valeurs multiples

Lorsque le champ de formulaire accepte plusieurs valeurs, comme un SelectMultiple ou un groupe de Checkbox, le DataPresentation affiche toutes les valeurs sélectionnées. Elles s'affichent à la suite, comme une phrase : séparées par une virgule, avec « et » avant la dernière. Les valeurs gardent l'ordre de leur saisie.

| Nombre de valeurs | Affichage |
| --- | --- |
| Une | Lyon |
| Deux | Lyon et Nantes |
| Trois ou plus | Lyon, Nantes et Paris |

### Sans valeur

Lorsque la donnée n'a pas été renseignée, le DataPresentation affiche un tiret cadratin (—) à la place de la valeur. La donnée garde ainsi sa place dans la grille, et l'utilisateur comprend qu'elle existe mais reste vide.

* **Ne masquons pas une donnée vide** : la grille se décalerait d'une ressource à l'autre.
* **Un tiret ne remplace jamais un zéro** : un montant nul s'affiche « 0,00 € ».
* **Le tiret s'accompagne d'un texte pour les lecteurs d'écran**, comme « Non renseigné », puisqu'un lecteur d'écran ne le vocalise pas toujours.
