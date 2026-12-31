# multi-select — Design Guidelines

**Sommaire**

- Design
  - Anatomie
  - Options
    - Placeholder
    - Champ désactivé
    - Faux indicateur de sélection
    - Nombre maximum de Chips
    - Regroupements d'options
    - Bouton d'ajout d'option
    - Sélection de collaborateurs
  - Tout sélectionner
    - Modes de sélection
    - Fonctionnement et affichage
  - Listes arborescentes
    - Principe
    - Raccourcis
    - Affichage repliable
    - Départements
    - Entités légales et établissements
  - Comportement
    - Recherche
    - État vide
    - Chargement
    - États spécifiques
    - Responsive
  - Règles d'utilisation
    - Checkbox ou Select
    - Affichage du label
    - Choisir une largeur appropriée
    - Largeur du menu déroulant
  - Évolutions envisagées
    - Sélection dynamique de départements
- Design (iOS)
  - Anatomie
  - Options
    - Bouton d'ajout d'option
  - Comportement
    - Recherche
    - État vide
    - Nombre d'options sélectionnées
    - Affichage des résultats
  - Règles d'utilisation
    - Résumé de sélection
    - Orientation du chevron
- Design (Android)
  - Anatomie
  - Options
    - Bouton d'ajout d'option
  - Comportement
    - Recherche
    - État vide
    - Nombre d'options sélectionnées
    - Affichage des résultats
  - Règles d'utilisation
    - Positionnement du label
    - Résumé de sélection
    - Orientation du chevron
- Content
  - Contenu et rédaction
    - Label
    - Message
    - Libellés de sélection

> Sourced from [Prisme / ZeroHeight](https://prisme.lucca.io/94310e217/p/927519)

# Design

**Mots-clés :**multi-select, sélection, multiple

**Des questions, commentaires ou retours ?**Laisser un commentaire sur Figma ou contactez-nous sur Slack :*#design-system-public*

## Anatomie

## Options

### Placeholder

Le Placeholder « **Sélectionner…** » est obligatoire. Il invite l'utilisateur à choisir une option et disparaît dès qu'il a fait son choix. L'objet de la sélection, lui, est porté par le Label.

Seule exception : quand le champ vide vaut « tout », un faux indicateur de sélection remplace le Placeholder.

- **Do** : Utilisons seulement « Sélectionner… » comme Placeholder dans les Select.
- **Don't** : N’utilisons pas de Placeholder pour indiquer un état vide dans un Select.
- **Don't** : N'indiquons pas l'objet de la sélection dans le Placeholder du Select.
- **Don't** : N'omettons pas le Placeholder « Sélectionner… », il est obligatoire dans un Select, sauf quand un faux indicateur de sélection le remplace.

### Champ désactivé

Un champ désactivé reste visible, mais l'utilisateur ne peut ni ouvrir la liste des options, ni en changer la valeur. Un Tooltip s'affiche au survol pour expliquer pourquoi.

- **Don't** : N'affichons pas de Placeholder dans un champ désactivé vide.
- **Don't** : N'affichons pas la croix « Tout effacer » dans un champ désactivé rempli : l'utilisateur ne peut pas interagir avec le champ.

### Faux indicateur de sélection

Dans un écran de paramètres, le SelectMultiple sert souvent à délimiter une population : établissements, départements, métiers, qualifications. Quand l'utilisateur ne coche rien, deux lectures existent dans nos produits, et c'est l'équipe de développement qui tranche en traitant la liste vide comme « tout » ou non.

Quand elle la traite comme « tout », le champ vide ne restreint rien : toutes les options entrent dans le périmètre, y compris celles créées plus tard. Affichons alors un faux indicateur de sélection à la place du Placeholder, par exemple « Toutes les qualifications », pour que l'utilisateur lise la valeur réelle du champ plutôt qu'une invitation à le remplir.

N'indiquons pas ce champ comme obligatoire : le vide est ici la valeur voulue, et un champ obligatoire ne pourrait plus dire « tout ». Il peut en revanche proposer « Tout sélectionner », pour que l'utilisateur coche tout puis retire quelques options.

### Nombre maximum de Chips

L'option `maxValuesShown` limite le nombre de Chips affichées dans le champ, 500 par défaut. Au-delà, une Chip « +X » prend la suite de la dernière et indique combien d'options s'ajoutent.

- **Don't** : Sans « Tout sélectionner », ne remplaçons pas les Chips par un compteur unique : une Chip par option reste plus lisible.

### Regroupements d'options

Les options peuvent être regroupées en catégories. Un titre se place alors en tête de chaque catégorie, avec un bouton « Tout sélectionner » qui coche toutes ses options. Ce bouton apparaît seulement au survol de la ligne du groupe ou de l'une de ses options.

Pendant une recherche, le nom de la catégorie s'affiche en texte secondaire sous chaque option, pour que l'utilisateur la situe toujours.

### Bouton d'ajout d'option

Lorsque la création est une action fréquente, l'option « + Ajouter une nouvelle option » s'affiche en permanence en fin de liste. Si la liste défile, elle reste visible au bas du menu déroulant.

Quand l'option n'est pas affichée par défaut, l'utilisateur peut tout de même créer une option après avoir saisi une recherche : le bouton « Ajouter [Terme recherché] » apparaît et pré-remplit le nom de la nouvelle option.

### Sélection de collaborateurs

Le champ de collaborateurs s'active avec l'attribut `users` sur `lu-multi-select`. Les homonymes y sont détectés automatiquement : une information complémentaire s'affiche sous leur nom, pour les distinguer.

#### Inclure les collaborateurs partis

Par défaut, le champ n'affiche que les collaborateurs actifs. L'option `enableFormerEmployees` ajoute en tête du menu une case qui étend la liste aux collaborateurs partis.

#### Mise en avant de l'utilisateur

Tant que la recherche est vide, le nom de l'utilisateur connecté s'affiche en premier, précédé de « Moi : », pour qu'il se sélectionne plus vite. Ce comportement est activé par défaut ; `displayMeOption` permet de le désactiver.

#### Affichage de l'avatar

Le composant n'affiche pas l'avatar par défaut. Pour afficher l'avatar ou les initiales à côté de chaque nom, passons par un gabarit d'option personnalisé, `customUserOptionTpl`.

## Tout sélectionner

« Tout sélectionner » est plus qu'un raccourci : il change la nature de ce que le champ envoie. Il s'active avec l'attribut `withSelectAll` sur `lu-multi-select`, et s'affiche en première ligne du menu déroulant.

Ne le proposons pas sur une liste arborescente. La racine de l'arbre n'y est pas exposée : l'option ne cocherait que les parents d'aujourd'hui, alors que son libellé promet l'organisation entière.

### Modes de sélection

Avec « Tout sélectionner », le champ n'envoie plus une simple liste, mais un mode. Sans lui, ces modes n'existent pas : le champ produit une liste d'identifiants, vide ou non.

| Mode | Ce que le champ envoie |
| --- | --- |
| `none` | Rien n'est coché |
| `all` | Tout, sans liste d'identifiants |
| `include` | Une liste d'identifiants |
| `exclude` | Tout, moins ces identifiants-là |

Le clic sur « Tout sélectionner » envoie `all`. Décocher ensuite une option fait passer le champ en `exclude`. Décocher la dernière option restante le ramène à `none` : il repart de zéro plutôt que de dire « Tout sauf les 128 ». À l'inverse, cocher une à une la dernière option manquante produit aussi `all`.

### Fonctionnement et affichage

Aujourd'hui, la sélection s'enregistre toujours comme une liste de liaisons, une par option, et jamais comme un mode. Ce que le champ affiche dépend donc de ce que l'utilisateur a fait.

**Tout est sélectionné.** Le champ envoie `all`, mais chaque option est enregistrée une à une. Il affiche un compteur sous forme de Chip unique, au format « XX données », le nom de la donnée accordé au nombre : « 128 qualifications », « 12 métiers ».

Au rechargement, le champ relit une liste et repasse en `include`. Il affiche toujours « 128 qualifications », mais la sélection est devenue une liste figée : une qualification créée entre-temps n'en fait pas partie. La case « Tout sélectionner » n'est plus cochée : elle passe à l'état `mixed`, comme pour une sélection partielle.

**Une option est décochée après « Tout sélectionner ».** Le champ envoie `exclude`, mais ce mode n'est pas conservé : le champ enregistre les options restantes, par exemple 124 liaisons sur 128, et le compteur affiche « 124 qualifications ».

**Des options sont cochées une à une.** Avec « Tout sélectionner », le champ affiche aussi un compteur dès que deux options sont cochées. Une seule option cochée, ou une seule restante après exclusion, apparaît en Chip.

**Le champ est laissé vide.** Il peut valoir « tout », si l'équipe le décide. Il affiche alors le faux indicateur de sélection.

N'annonçons donc pas une règle que l'enregistrement ne garde pas. « Toutes les qualifications » promet que les qualifications créées demain rejoindront la sélection : avec une liste figée, le libellé deviendrait faux au premier rechargement. Une liste figée se compte.

- **Do** : Affichons « 128 qualifications » quand le champ enregistre une liste figée.
- **Don't** : N'affichons pas « Toutes les qualifications » quand le champ enregistre une liste figée : le libellé promet des options que la sélection ne contiendra pas.

## Listes arborescentes

Deux jeux de données utilisent aujourd'hui une liste arborescente : les entité légales avec leurs établissements, les départements avec leurs sous-départements. Les règles qui suivent valent pour les deux, puis chacun a sa section, parce que ce que l'utilisateur coche n'y veut pas dire la même chose. « Tout sélectionner » ne s'y propose pas.

### Principe

Chaque enfant apparaît en retrait sous son parent, et quand l'utilisateur coche un parent, ses enfants sont cochés avec lui. Pendant une recherche, affichons l'arborescence entière, parents et enfants, pour que l'utilisateur situe toujours un résultat dans sa branche.

La case à cocher d'un parent reflète l'appartenance du parent lui-même à la sélection, jamais celle de ses enfants. Elle ne prend donc jamais l'état `mixed`.

- **Do** : La case à cocher d'un parent dit si ce parent appartient lui-même à la sélection.
- **Don't** : N'affichons jamais la case d'un parent dans l'état mixed : l'utilisateur ne saurait plus si le parent est sélectionné.

### Raccourcis

Sur la ligne d'un parent, deux boutons couvrent les sélections partielles : l'un coche le parent seul, l'autre seulement ses enfants. Ils apparaissent au survol de la ligne. Au clavier, `Ctrl` + `Entrée` et `Maj` + `Entrée`.

Leur libellé nomme la donnée, jamais la place dans la hiérarchie : « parent » et « enfant » décrivent l'arbre, pas l'organisation de l'utilisateur.

- **Do** : Nommons la donnée : « Seulement ce département », « Seulement les sous-départements ».
- **Don't** : N'écrivons pas « Seulement le parent » ni « Seulement les enfants ».

### Affichage repliable

Les enfants peuvent se replier sous leur parent. Un chevron devant le parent déplie ou replie ses enfants, et la case du parent coche la branche entière. La recherche déplie les parents dont un enfant correspond, pour que le résultat reste visible.

### Départements

Cocher un département coche aussi tous ses sous-départements, et le champ enregistre le département et chacun d'eux, à plat, comme une liste d'identifiants. Au rechargement, il relit cette liste : un sous-département créé entre-temps n'y entre pas.

Le champ affiche une Chip par département coché, sous-départements compris. Décocher un sous-département le retire simplement de la liste. Les raccourcis « Seulement ce département » et « Seulement les sous-départements » cochent le département seul, ou ses seuls sous-départements.

### Entités légales et établissements

Une entité légale contient des établissements, et désigner l'un ou l'autre ne donne pas le même résultat dans le temps. Le champ mélange les deux niveaux dans la même liste : l'utilisateur coche une entité légale entière, des établissements isolés, ou les deux à la fois.

Une entité légale cochée vaut comme une règle : elle couvre ses établissements d'aujourd'hui et ceux ouverts plus tard. Dès que l'utilisateur décoche un établissement sous une entité légale cochée, le champ abandonne la règle et retient la liste des établissements encore cochés : ceux ouverts plus tard ne la rejoignent pas.

Dans le champ, une entité légale cochée apparaît en une seule Chip, à son seul nom et précédée de l'icône `icon-buildingCompany`. Ses établissements n'ont pas chacun leur Chip.

Par défaut, les entités légales s'affichent repliées : l'utilisateur déplie celles qu'il veut détailler.

## Comportement

### Recherche

La recherche se fait directement dans le champ de saisie, et le menu déroulant se réduit aux résultats. Par défaut, elle se réinitialise après une sélection, et le menu affiche de nouveau toutes les options.

L'option `keepSearchAfterSelection` conserve la recherche après une sélection, au choix de l'équipe : l'utilisateur coche alors plusieurs résultats d'une même recherche.

### État vide

Quand le menu déroulant n'a aucune option à afficher, son message dit pourquoi : aucune donnée n'existe encore, ou la recherche ne donne aucun résultat. L'utilisateur sait ainsi s'il doit créer une donnée ou reformuler sa recherche.

Le bouton d'ajout d'option peut apparaître sous ce message, pour créer la donnée depuis le Select ou via une Dialog.

### Chargement

L'indication de chargement prévient l'utilisateur que des données arrivent. Elle apparaît à l'ouverture du menu déroulant, pendant une recherche, et au défilement quand une nouvelle page de données arrive.

### États spécifiques

#### Affichage d'une erreur

Un message d'erreur s'affiche sous le champ quand ses exigences ne sont pas remplies, et l'utilisateur ne peut pas soumettre le formulaire tant qu'il ne les corrige pas. S'il existait un message d'aide, le message d'erreur en reprend les informations.

#### Option sélectionnée en alerte ou en erreur

Une alerte ou une erreur peut porter sur une ou plusieurs options sélectionnées. La Chip correspondante porte alors le feedback, par sa couleur et son icône : l'utilisateur voit sur quelle option agir.

### Responsive

Sur petit écran, le menu déroulant laisse place à une Dialog en mode `sheet`. Le survol n'y existe pas : les boutons qui n'apparaissent qu'au survol — « Tout sélectionner » des groupes, raccourcis de l'arbre — y restent visibles en permanence.

## Règles d'utilisation

### Checkbox ou Select

Privilégions un groupe de Checkbox plutôt qu'un SelectMultiple quand l'utilisateur doit voir toutes les options d'un coup, les comparer, quand elles sont peu nombreuses — en général entre deux et cinq —, ou quand l'action est fréquente : les Checkbox se cochent sans ouvrir de menu.

- **Do** : Privilégions un groupe de Checkbox quand l'utilisateur doit voir toutes les options possibles.
- **Caution** : N'utilisons pas de Select si le Label ne permet pas d'expliciter les options possibles.

### Affichage du label

Chaque Select porte un Label : sans lui, le champ est ambigu et inaccessible.

- **Do** : Affichons systématiquement un Label aux champs de formulaire.
- **Don't** : N'affichons pas un Select sans Label.

### Choisir une largeur appropriée

Le SelectMultiple occupe toute la largeur disponible dans un formulaire, soit les quatre colonnes de la grille de construction : une largeur réduite dessert l'affichage des options sélectionnées.

- **Do** : Le SelectMultiple occupe les 4 colonnes de la grille de construction.
- **Don't** : N'affichons pas un SelectMultiple sur 1, 2 ou 3 colonnes.

### **Largeur du menu déroulant**

Le menu déroulant est au moins aussi large que le champ. Il peut s'élargir si des options demandent plus de place.

- **Do** : Le menu déroulant garde toujours une largeur minimale équivalente à celle du Select.
- **Don't** : N'adaptons pas la largeur du menu déroulant à son seul contenu, au risque de le rendre plus petit que le Select.

## Évolutions envisagées

Ces comportements ne sont pas encore disponibles. Ils sont décrits ici pour cadrer les prochaines évolutions du composant.

### Sélection dynamique de départements

Avec le DynamicDepartmentSelect, le champ retiendra une règle plutôt qu'une liste. Un département coché couvrira ses sous-départements actuels et ceux créés plus tard : la sélection survivra aux réorganisations. « Seulement ce département » écartera aussi les sous-départements à venir.

Le libellé de la Chip suivra le mouvement. Aujourd'hui, `Finance` n'a pas de sous-département et la Chip affiche `Finance`. Le jour où quelqu'un en crée un, elle affiche `Finance et ses sous-départements`, ce qui prévient l'utilisateur que le nouveau venu a rejoint sa sélection. Les sous-départements n'auront pas chacun leur Chip.

Décocher un sous-département sous un département coché fera abandonner la règle, car le champ ne sait pas décrire une branche moins ses exceptions. La sélection redeviendra une liste figée, avec une Chip par département encore coché, le département compris.

| L'utilisateur a coché | La Chip affiche |
| --- | --- |
| Un département sans sous-département | `Finance` |
| Un département et ses sous-départements | `Operations Department et ses sous-départements` |
| Un département seul | `Operations Department` |
| Des sous-départements sans leur département | Une Chip par sous-département |
| Un département, puis un sous-département décoché | Une Chip par département encore coché |

# Design (iOS)

## Anatomie

## Options

### Bouton d'ajout d'option

Lorsque la création est une action fréquente, l'option d’ajout est affichée en permanence en haut à droite de l’écran.

L'utilisateur a la possibilité d'ajouter une nouvelle option après avoir saisi une recherche, si celle-ci n’a donné aucun résultat.

## Comportement

### Recherche

La recherche se fait depuis la barre de recherche en haut de l’écran de sélection. Les résultats sont mis à jour en temps réel lors de la saisie au clavier.

Lorsque l’utilisateur sélectionne une option, il reste dans le contexte de recherche. Il est possible de quitter la recherche en appuyant sur le bouton “Annuler” à côté de la barre de recherche.

### État vide

Le contenu de l’écran de sélection se transforme en *empty state* lorsqu'il n'existe aucune donnée disponible ou qu'une recherche ne donne aucun résultat. Le message doit être adapté pour chacun de ces cas.

Cet état peut être cumulé avec l'ajout de option. C'est notamment pratique pour pouvoir créer une nouvelle donnée directement via une Fullscreen Sheet.

### Nombre d'options sélectionnées

Le nombre d’options sélectionnées est affiché dans un compteur à côté du bouton de validation.

Si aucune option n’est sélectionnée, le compteur n’est pas affiché.

### Affichage des résultats

Les options sélectionnées s’affichent avec le composant Chip à l’intérieur du Select, sur une seule ligne. Un effet de débordement est présent si les résultats dépassent de la largeur du Select.

Il est possible de voir les options suivantes à l’aide du swipe.

## Règles d'utilisation

### Résumé de sélection

N’affichons pas les options sélectionnées depuis l’écran de sélection : elles minimisent la zone d’affichage et rendent la lecture de l’écran plus difficile.

Privilégions l’affichage des options depuis l’Input seulement.

- **Do** : Les options peuvent être consultées après la validation en utilisant le format Chip.
- **Don't** : Le nombre d'options visibles à l’écran est drastiquement réduit lorsque les options sélectionnées sont affichées au dessus du bouton de sélection.

### Orientation du chevron

L’ouverture de l’écran de sélection provoque un changement de page. Le chevron doit donc être orienté vers la droite pour indiquer la présence d’une navigation.

# Design (Android)

## Anatomie

## Options

### Bouton d'ajout d'option

Lorsque la création est une action fréquente, l'option d’ajout est affichée en permanence en haut à droite de l’écran.

L'utilisateur a la possibilité d'ajouter une nouvelle option après avoir saisi une recherche, si celle-ci n’a donné aucun résultat.

## Comportement

### Recherche

La recherche se fait depuis la barre de recherche en haut de l’écran de sélection. Les résultats sont mis à jour en temps réel lors de la saisie au clavier.

Lorsque l’utilisateur sélectionne une option, il reste dans le contexte de recherche. 

### État vide

Le contenu de l’écran de sélection se transforme en *empty state* lorsqu'il n'existe aucune donnée disponible ou qu'une recherche ne donne aucun résultat. Le message doit être adapté pour chacun de ces cas.

Cet état peut être cumulé avec l'ajout de option. C'est notamment pratique pour pouvoir créer une nouvelle donnée directement via une Fullscreen Cover.

### Nombre d'options sélectionnées

Le nombre d’options sélectionnées est affiché dans un compteur à côté du bouton de validation.

Si aucune option n’est sélectionnée, le compteur n’est pas affiché.

### Affichage des résultats

Les options sélectionnées s’affichent avec le composant Chip à l’intérieur du Select, sur une seule ligne. Un effet de débordement est présent si les résultats dépassent de la largeur du Select.

Il est possible de voir les options suivantes à l’aide du swipe.

## Règles d'utilisation

### Positionnement du label

Sur Android, le label est positionné à l’intérieur du champ de sélection. Ce choix est fait pour respecter les spécifications de **[Material Design](https://m3.material.io/components/text-fields/specs#6d654d1d-262e-4697-858c-9a75e8e7c81d)** sur les champs de formulaire.

- **Do** : Le label à l’intérieur du champ permet de maximiser la zone de touche.

### Résumé de sélection

N’affichons pas les options sélectionnées depuis l’écran de sélection : elles minimisent la zone d’affichage et rendent la lecture de l’écran plus difficile.

Privilégions l’affichage des options depuis l’Input seulement.

- **Do** : Les options peuvent être consultées après la validation en utilisant le format Chip.
- **Don't** : Le nombre d'options visibles à l’écran est drastiquement réduit lorsque les options sélectionnées sont affichées au dessus du bouton de sélection.

### Orientation du chevron

L’ouverture de l’écran de sélection provoque un changement de page. Le chevron doit donc être orienté vers la droite pour indiquer la présence d’une navigation.

# Content

## Contenu et rédaction

### **Label**

Le Label répond clairement à « qu'est-ce que je sélectionne ? », en restant descriptif et minimaliste. Écrivons-le toujours au singulier, même quand le champ accepte plusieurs valeurs : la Checkbox et les Chips signalent déjà la multiplicité. Label, Placeholder, valeurs et message d'aide commencent par une majuscule, le reste en minuscule.

- **Do** : Utilisons le singulier pour les labels.
- **Don't** : N'utilisons pas le pluriel, il suggère qu'il faut choisir plusieurs options.
- **Don't** : N'utilisons pas le pluriel optionnel entre parenthèses, il casse la lecture.
- **Don't** : N'utilisons pas de verbe d'action dans le Label : le composant suffit à indiquer ce qui est attendu.

### **Message**

Le message d'aide, porté par un Tooltip, explique le contexte que le Label ne dit pas — pourquoi et quand — sur deux lignes au maximum, une seule idéalement. Il se termine par un point.

### **Libellés de sélection**

Le champ produit lui-même certains libellés, quand il nomme une règle plutôt que d'énumérer des options. Écrivons-les en mots : pas d'abréviation, pas de symbole (`+`, `−`, `/`), pas de pronom de reprise. Un libellé écrit en mots se lit et se traduit sans ambiguïté.

| Ce que le champ a retenu | Le libellé s'écrit |
| --- | --- |
| Toutes les options, en liste figée | `128 qualifications` |
| Rien, quand le vide vaut « tout » | `Toutes les qualifications` |
| Un département et ses sous-départements | `Operations Department et ses sous-départements` |
| Un département seul | `Operations Department` |
