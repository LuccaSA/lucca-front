# box — Design Guidelines

**Sommaire**

- Design
  - Choisir sa Box
  - Structurer une interface
    - Intention
    - Thèmes
  - Mettre en avant un contenu
    - Intention
    - Thèmes
    - Ornements
  - DisclosureBox
  - Règles d'utilisation
    - La Box n'est pas cliquable
    - Cohérence dans un groupe
- Content
  - Contenu et rédaction
    - Titre
    - Sous-titre

> Sourced from [Prisme / ZeroHeight](https://prisme.lucca.io/94310e217/p/1926ca)

# Design

**Mots-clés :**boîte, conteneur, encadré, bloc, encart

**Des questions, commentaires ou retours ?**Laissez un commentaire sur Figma ou contactez-nous sur Slack :*#design-system-public*

## Choisir sa Box

Le composant Box délimite un espace dans la page pour regrouper un contenu. Il sert deux intentions : structurer une interface ou mettre en avant un contenu.

| Intention | Effet | Thèmes | Ornement |
| --- | --- | --- | --- |
| **Structurer une interface** | La Box organise la page sans attirer l'œil. | `white`, `neutral`, `sunken` | Non |
| **Mettre en avant un contenu** | La Box se détache du reste de la page. | `fancyWhite`, `fancyLight`, `fancyDark` | Oui |

La Box n’est pas un composant de navigation, dans ce cas d’usage, utilisons la Card. Concernant les données chiffrées, nous utilisons un HighlightData.

## Structurer une interface

### Intention

La Box délimite un groupe de contenus liés : les paramètres d'une même rubrique, un récapitulatif, une liste de documents. Elle hiérarchise la lecture sans concurrencer le contenu.

Pour ce cas d’usage nous pouvons utiliser les thèmes `white`, `neutral` et `sunken.`

### Thèmes

Un thème modifie uniquement la couleur de fond. Le titre et le sous-titre gardent les mêmes couleurs de texte.

| Thème | Fond | Quand l'utiliser |
| --- | --- | --- |
| **white** | `--pr-t-elevation-surface-raised` | Sur fond gris (`--pr-t-elevation-surface-default`). |
| **neutral** | `--pr-t-elevation-surface-default` | Sur fond blanc (`--pr-t-elevation-surface-raised`). |
| **sunken** | `--pr-t-elevation-surface-sunken` | Sur fond gris (`--pr-t-elevation-surface-default`) pour signaler un renfoncement. |

#### BubbleIcon

Le BubbleIcon qualifie le contenu d'un coup d'œil.

Affichons **un seul BubbleIcon par Box**, et uniquement quand l'icône apporte une information que le titre ne porte pas. Le BubbleIcon ne déclenche aucune action et n’est pas disponible pour les autres cas d’usage.

- **Don't** : N’affichons pas plusieurs BubbleIcon par Box.

## Mettre en avant un contenu

### Intention

Les thèmes `fancyWhite`, `fancyLight` et `fancyDark` détachent visuellement la Box du reste de la page. Gardons une seule Box de ce type par écran, sinon plus rien ne ressort.

- **Don't** : N'affichons pas deux Box fancy sur un même écran

### Thèmes

| Thème | Fond | Quand l'utiliser |
| --- | --- | --- |
| `fancyWhite` | `--pr-t-elevation-surface-raised` | Sur fond gris, pour décorer une Box. |
| `fancyLight` | `product50` | Sur fond blanc, pour colorer une Box. |
| `fancyDark` | `product100` | Sur fond gris, pour colorer une Box. |

### Ornements

Sur ces trois thèmes, nous pouvons ajouter des bulles et des illustrations dans la Box, mais cela ne doit pas se faire aux dépens de la lisibilité. **L’illustration ne doit pas être trop complexe**. Merci de vous référer à la liste des illustrations disponibles via le composant. Si besoin, ne pas hésiter à contacter le Studio.

La couleur des bulles s’adapte en fonction du thème (plus ou moins foncé).

- **Do** : Ajoutons toujours les ornements à droite du contenu de la Box.
- **Don't** : N’ajoutons pas d’ornement si des éléments sont présents à droite de la Box.
- **Don't** : N’associons pas un BubbleIcon et des ornements dans une même Box.

## DisclosureBox

Quand le contenu de la Box est secondaire et peut rester masqué par défaut, utilisons le composant DisclosureBox. Ce composant permet d’ajouter une zone de titre cliquable qui déplie un panneau.

Ce composant est aussi disponible pour les thèmes `fancyWhite`, `fancyLight` et `fancyDark`. Il n’est en revanche pas possible d’y ajouter des ornements comme sur une Box classique, pour ne pas perturber l’interactivité de la DisclosureBox.

- **Do** : Plaçons les actions dans le panneau déplié.
- **Don't** : N’ajoutons jamais de bouton dans la zone de titre pour remplacer le chevron
- **Do** : Utilisons l’option disclosure sans ornements.
- **Don't** : N’utilisons pas d’ornements avec l’option Disclosure
- **Do** : Affichons les informations critiques (message d'erreur, échéance, action obligatoire) dans la zone de titre, visible panneau replié.
- **Don't** : Ne masquons pas les informations critiques dans le panneau.

## Règles d'utilisation

### La Box n'est pas cliquable

- **Do** : Laissons les Box statiques.
- **Don't** : N’ajoutons pas d’interaction sur les Box.

### Cohérence dans un groupe

Lorsque les Box sont alignées, gardons la même hauteur pour toutes les Box et gardons la même hiérarchie de l’information.

- **Do** : Gardons la même hauteur entre toutes les Box.
- **Don't** : N'alignons pas des Box de tailles différentes et ne mélangeons pas des Box avec des contenus différents.

# Content

## Contenu et rédaction

### Titre

Le titre nomme le contenu regroupé. Rédigez-le sous forme de groupe nominal ou de verbe + objet, sans point final.

* ✅ « Justificatifs acceptés »
* ✅ « Configurer les notifications »
* ❌ « Voici la liste des justificatifs que vous pouvez envoyer. »

Appliquez les guidelines sur le titre.

### Sous-titre

Le sous-titre précise le titre en une phrase de 20 mots maximum, avec un point final. Il n'en reprend ni les mots ni le sens.

* ✅ Titre : « Justificatifs acceptés » — Sous-titre : « Lucca lit les formats PDF, JPG et PNG jusqu'à 5 Mo. »
* ❌ Titre : « Justificatifs acceptés » — Sous-titre : « Liste des justificatifs acceptés. »

Masquez le sous-titre plutôt que de le remplir avec une redite.
