# Couleurs

**Sommaire**

- Product
  - Utilisation
    - Actions
    - Arrière-plans
    - Configuration CSS
- Neutral
  - Utilisation
    - Arrière-plans
    - Bordures
    - Textes
  - Palette
- Semantics
  - Utilisation
    - Accessibilité
  - Palettes
- Decoratives
  - Utilisation
    - Configuration CSS
  - Palettes
- Accessibilité
  - Accessibilité
  - Grilles
    - Neutral vs Product
    - Product vs Product
    - Neutral vs Neutral
- Tokens
  - Text
  - Input

# Product

## **Utilisation**

Le nuancier “Product” correspond à la couleur principale du produit.

Il en existe une par gamme de produit : Spend Management, Time and Activities, Talent Management, Compensation and Benefits, Cloud Control, Employee Administration).

Ce nuancier définit donc le produit et permet de hiérarchiser l’information sur l’interface, notamment via les actions.

### **Actions**

La Product 700 est utilisée pour les actions principales (boutons, liens, etc.) ainsi que pour les éléments d’interactions comme les Checkboxes ou les Radios. Pour les interactions, on utilisera le Product 800 au survol et la 900 pour l’état “*active*”.

Cette couleur est utilisée pour guider l’utilisateur sur l’interface, sur ce qu’il doit y faire.

### **Arrière-plans**

La Product 50 peut-être utilisée pour les arrière-plans, notamment sur une ligne sélectionnée dans un tableau. Comme le reste du nuancier Produit, elle sert à guider l’oeil de l’utilisateur sur où il se trouve et ce qu’il doit faire. La Product 100 est utilisée au survol de ces éléments.

### Configuration CSS

*Lucca Front* propose une configuration permettant d'appliquer la couleur du produit sur les différents composants ainsi qu'une sélection des palettes chargées, afin de réduire le poids du fichier CSS final.

Par défaut, la couleur produit est le orange Lucca. Il est possible de remplacer cette palette par une couleur produit, fournie par Lucca Front :

```css
@use '@lucca-front/scss/src/commons/config' with (
	$product: 'cleemy', /* pagga | timmi | poplee | cc | coreHR */
);
```

Cette palette sera accessible via un lot de variables CSS (`--palettes-product-700`), une classe palette (`.palette-product`), ainsi qu'un lot d'utilitaires.

#### **Palettes produits supplémentaires**

Il est possible de charger une ou plusieurs palettes produits supplémentaires :

```css
@use '@lucca-front/scss/src/commons/config' with (
	$palettesOtherProduct: ('pagga', 'timmi', 'poplee', 'cc', 'coreHR'), /* 'all' pour sélectionner toutes les palettes */
);
```

Ces palettes seront accessibles via un lot de variables CSS (`--palettes-pagga-700`), une classe palette (`.palette-pagga`) applicable sur certains composants et via un jeu d'utilitaires.

# Neutral

## **Utilisation**

Le nuancier “*Neutral*” est omniprésent dans les interfaces : arrière-plans, textes, bordures. Il ne sert pas particulièrement à mettre en avant des informations et reste très en retrait en comparaison du nuancier “*Product*”.

### **Arrière-plans**

Pour en savoir plus sur l'utilisation du nuancier Neutral pour les arrières-plan, vous pouvez regarder la guideline Élévations.

### **Bordures**

Neutral 200 est utilisée pour les bordures qui servent à construire les interfaces (Divider, Data table, etc.).

Pour apporter plus de contraste, les champs de formulaires (Textfield, Select, etc.) utilisent une bordure en Neutral 300 (Neutral 400 au survol). Des tokens spécifiques aux champs de formulaire existent.

### **Textes**

Pour en savoir plus sur l'application du nuancier Neutral sur les textes, vous pouvez vous référer à la guideline dédiée à la typographie.

## **Palette**

| Token | Value |
| --- | --- |
| color.neutral.0 | #FFFFFF |
| color.neutral.25 | #F3F6FC |
| color.neutral.50 | #E7EDF9 |
| color.neutral.100 | #DBE3F5 |
| color.neutral.200 | #CED9EE |
| color.neutral.300 | #BECBE4 |
| color.neutral.400 | #ACBBD7 |
| color.neutral.500 | #8396B9 |
| color.neutral.600 | #586A8D |
| color.neutral.700 | #445473 |
| color.neutral.800 | #2A3551 |
| color.neutral.900 | #0B1732 |

# Semantics

## **Utilisation**

Les couleurs jouent un rôle essentiel dans la communication visuelle des interfaces utilisateur. Nous assignons des significations génériques à un ensemble de couleurs nommées “Semantics” pour garantir une expérience cohérente pour les utilisateurs.

* Le nuancier **Success** utilise la couleur verte, couramment utilisée pour représenter les informations de succès dans les interfaces utilisateur. Elle est associée à des notions telles que la réussite, la validation et l'approbation et est utilisée en ce sens dans les interfaces Lucca.
* Le nuancier **Warning** se base sur la couleur orange. Cette couleur est souvent utilisée pour représenter des informations de mise en garde ou d'avertissement dans les interfaces utilisateur. L'utilisation du orange pour mettre en évidence des éléments importants permet aux utilisateurs de se focaliser sur des informations ou des actions qui nécessitent une attention particulière.
* Le nuancier **Critical** utilise la couleur rouge souvent utilisée pour représenter des informations d'erreur, d'avertissement ou d'échec dans les interfaces utilisateur. Elle est associée à des notions telles que le danger, l'erreur ou l'invalidité. L'utilisation du rouge permet de signaler des problèmes, des erreurs ou des actions incorrectes aux utilisateurs de manière visuellement saisissante. La couleur rouge attire l'attention et crée une sensation d'urgence, incitant les utilisateurs à prendre des mesures pour corriger les erreurs ou éviter les problèmes.

### **Accessibilité**

Il est essentiel d’associer ces couleurs sémantiques avec un texte explicatif ou une icône claire pour assurer une compréhension universelle. Cela garantit que les utilisateurs ayant des difficultés à distinguer les couleurs puissent également comprendre la signification de manière précise.

## **Palettes**

| Token | Value |
| --- | --- |
| color.critical.50 | #FFEBEC |
| color.critical.100 | #FFD2D4 |
| color.critical.200 | #FDBEBE |
| color.critical.300 | #FAA3A3 |
| color.critical.400 | #FA8989 |
| color.critical.500 | #F76E6E |
| color.critical.600 | #F15050 |
| color.critical.700 | #D22629 |
| color.critical.800 | #AA0E0E |
| color.critical.900 | #630303 |
| color.warning.50 | #FFF2DB |
| color.warning.100 | #FFE9C2 |
| color.warning.200 | #FFDB9E |
| color.warning.300 | #FFD080 |
| color.warning.400 | #FFC35C |
| color.warning.500 | #FFB13D |
| color.warning.600 | #FF9D00 |
| color.warning.700 | #F08800 |
| color.warning.800 | #C25100 |
| color.warning.900 | #802A00 |
| color.success.50 | #DBFAE0 |
| color.success.100 | #BEF3C7 |
| color.success.200 | #A2EBAF |
| color.success.300 | #84E695 |
| color.success.400 | #68D97B |
| color.success.500 | #57C769 |
| color.success.600 | #39B155 |
| color.success.700 | #279B42 |
| color.success.800 | #0A762E |
| color.success.900 | #004D20 |

# Decoratives

## **Utilisation**

Les couleurs Decoratives jouent un rôle important au sein de notre palette visuelle, tant du point de vue esthétique que fonctionnel.

Elles revêtent une importance capitale dans la catégorisation des données, que l’on retrouve de diverses façon sur les interfaces Lucca (graphiques, dashboard, tag, etc.). Ainsi, ces couleurs ajoutent une couche de signification supplémentaire à notre design, permettant aux utilisateurs de rapidement identifier et associer des informations, tout en contribuant à l'attrait esthétique global de nos produits.

C’est couleurs ne peuvent pas vivre sans explication et doivent être systématiquement liées à une légende (texte, icône ou les deux).

### Configuration CSS

Toutes les palettes décoratives sont chargées par défaut. Afin d'alléger le poids du CSS en provenance de Lucca Front, il est possible de les retirer ou de n'appeler que celles nécessaires :

```css
@use '@lucca-front/scss/src/commons/config' with (
	$palettesDecorative: ('mint', 'watermelon'),
);
```

Ces palettes seront accessibles via un lot de variables CSS (`--palettes-mint-700`), une classe palette (`.palette-mint`) applicable sur certains composants et un via jeu d'utilitaires.

## **Palettes**

| Token | Value |
| --- | --- |
| color.blueberry.50 | #E1EBFF |
| color.blueberry.100 | #C5D8FF |
| color.blueberry.200 | #ADC8FF |
| color.blueberry.300 | #8EB3FF |
| color.blueberry.400 | #6B9CFF |
| color.blueberry.500 | #5489F8 |
| color.blueberry.600 | #3573F2 |
| color.blueberry.700 | #295CC2 |
| color.blueberry.800 | #1A4193 |
| color.blueberry.900 | #143270 |
| color.cacao.50 | #FCEEE5 |
| color.cacao.100 | #F7DECD |
| color.cacao.200 | #F4CFB6 |
| color.cacao.300 | #ECB895 |
| color.cacao.400 | #E4A072 |
| color.cacao.500 | #D98D56 |
| color.cacao.600 | #C4763D |
| color.cacao.700 | #9E5A24 |
| color.cacao.800 | #7A4214 |
| color.cacao.900 | #5D3212 |
| color.coral.50 | #FFEDE8 |
| color.coral.100 | #FFDCD1 |
| color.coral.200 | #FFCBBA |
| color.coral.300 | #FFB197 |
| color.coral.400 | #FF9471 |
| color.coral.500 | #FD7A4D |
| color.coral.600 | #EB5D26 |
| color.coral.700 | #C33E00 |
| color.coral.800 | #932F02 |
| color.coral.900 | #732301 |
| color.cucumber.50 | #DBF9EA |
| color.cucumber.100 | #C0F2D9 |
| color.cucumber.200 | #A0EAC4 |
| color.cucumber.300 | #6DDBA5 |
| color.cucumber.400 | #3BCC89 |
| color.cucumber.500 | #00BB6E |
| color.cucumber.600 | #00A155 |
| color.cucumber.700 | #008A45 |
| color.cucumber.800 | #006B36 |
| color.cucumber.900 | #005229 |
| color.cucumberContrasted.50 | #DBF9EA |
| color.cucumberContrasted.100 | #C0F2D9 |
| color.cucumberContrasted.200 | #A0EAC4 |
| color.cucumberContrasted.300 | #6DDBA5 |
| color.cucumberContrasted.400 | #3BCC89 |
| color.cucumberContrasted.500 | #00BB6E |
| color.cucumberContrasted.600 | #00A155 |
| color.cucumberContrasted.700 | #037F40 |
| color.cucumberContrasted.800 | #016031 |
| color.cucumberContrasted.900 | #004823 |
| color.dragonfruit.50 | #FFE5F7 |
| color.dragonfruit.100 | #FFD8F3 |
| color.dragonfruit.200 | #FFC5EE |
| color.dragonfruit.300 | #FDA7E6 |
| color.dragonfruit.400 | #F38CD9 |
| color.dragonfruit.500 | #E976CD |
| color.dragonfruit.600 | #D458BA |
| color.dragonfruit.700 | #AC4195 |
| color.dragonfruit.800 | #832F72 |
| color.dragonfruit.900 | #652457 |
| color.glacier.50 | #D1F5F5 |
| color.glacier.100 | #B3F0F1 |
| color.glacier.200 | #87E7E7 |
| color.glacier.300 | #32D8D9 |
| color.glacier.400 | #00CACA |
| color.glacier.500 | #00B7B7 |
| color.glacier.600 | #009999 |
| color.glacier.700 | #008586 |
| color.glacier.800 | #006B6B |
| color.glacier.900 | #005252 |
| color.glacierContrasted.50 | #D1F5F5 |
| color.glacierContrasted.100 | #B3F0F1 |
| color.glacierContrasted.200 | #87E7E7 |
| color.glacierContrasted.300 | #32D8D9 |
| color.glacierContrasted.400 | #00CACA |
| color.glacierContrasted.500 | #00B7B7 |
| color.glacierContrasted.600 | #009999 |
| color.glacierContrasted.700 | #047878 |
| color.glacierContrasted.800 | #015A5B |
| color.glacierContrasted.900 | #014242 |
| color.grape.50 | #F9EBFF |
| color.grape.100 | #F3D6FF |
| color.grape.200 | #EDC2FF |
| color.grape.300 | #DE9FF9 |
| color.grape.400 | #CD7EEE |
| color.grape.500 | #B95AE2 |
| color.grape.600 | #A440CF |
| color.grape.700 | #891EB8 |
| color.grape.800 | #680094 |
| color.grape.900 | #4C006B |
| color.kiwi.50 | #ECF7DD |
| color.kiwi.100 | #DAEDC1 |
| color.kiwi.200 | #C9E6A5 |
| color.kiwi.300 | #AFD87A |
| color.kiwi.400 | #96C855 |
| color.kiwi.500 | #7EBB33 |
| color.kiwi.600 | #5E9D00 |
| color.kiwi.700 | #4A7C01 |
| color.kiwi.800 | #386002 |
| color.kiwi.900 | #2C4B00 |
| color.lagoon.50 | #D5F3FF |
| color.lagoon.100 | #B4E9FF |
| color.lagoon.200 | #8DDDFE |
| color.lagoon.300 | #4DCAFA |
| color.lagoon.400 | #00B7F1 |
| color.lagoon.500 | #00A4DC |
| color.lagoon.600 | #008EC4 |
| color.lagoon.700 | #006C97 |
| color.lagoon.800 | #015274 |
| color.lagoon.900 | #00425D |
| color.lavender.50 | #F0E6FF |
| color.lavender.100 | #DFCDF9 |
| color.lavender.200 | #D6BDFC |
| color.lavender.300 | #C8A3FC |
| color.lavender.400 | #B98DF8 |
| color.lavender.500 | #A775EC |
| color.lavender.600 | #975CE7 |
| color.lavender.700 | #7549B9 |
| color.lavender.800 | #56328C |
| color.lavender.900 | #452A6F |
| color.lime.50 | #E3F7E0 |
| color.lime.100 | #CBECC6 |
| color.lime.200 | #B2E3AB |
| color.lime.300 | #8FD384 |
| color.lime.400 | #77CA6A |
| color.lime.500 | #59B94A |
| color.lime.600 | #24A105 |
| color.lime.700 | #147C00 |
| color.lime.800 | #0D5D01 |
| color.lime.900 | #084600 |
| color.mint.50 | #D3F5EE |
| color.mint.100 | #B7F3E7 |
| color.mint.200 | #92ECDA |
| color.mint.300 | #4BDCC2 |
| color.mint.400 | #00C6A5 |
| color.mint.500 | #00B492 |
| color.mint.600 | #009B7E |
| color.mint.700 | #008A6E |
| color.mint.800 | #006B56 |
| color.mint.900 | #004D3D |
| color.mintContrasted.50 | #D3F5EE |
| color.mintContrasted.100 | #B7F3E7 |
| color.mintContrasted.200 | #92ECDA |
| color.mintContrasted.300 | #4BDCC2 |
| color.mintContrasted.400 | #00C6A5 |
| color.mintContrasted.500 | #00B492 |
| color.mintContrasted.600 | #009B7E |
| color.mintContrasted.700 | #057A62 |
| color.mintContrasted.800 | #025E4C |
| color.mintContrasted.900 | #004D3D |
| color.pineapple.50 | #FEF7D7 |
| color.pineapple.100 | #FBF1B6 |
| color.pineapple.200 | #FAE999 |
| color.pineapple.300 | #F9E16C |
| color.pineapple.400 | #F8DC4F |
| color.pineapple.500 | #E7C623 |
| color.pineapple.600 | #D6B300 |
| color.pineapple.700 | #B89600 |
| color.pineapple.800 | #806700 |
| color.pineapple.900 | #665400 |
| color.pineappleContrasted.50 | #FEF7D7 |
| color.pineappleContrasted.100 | #FBF1B6 |
| color.pineappleContrasted.200 | #FAE999 |
| color.pineappleContrasted.300 | #F9E16C |
| color.pineappleContrasted.400 | #F8DC4F |
| color.pineappleContrasted.500 | #E7C623 |
| color.pineappleContrasted.600 | #A98C00 |
| color.pineappleContrasted.700 | #896E01 |
| color.pineappleContrasted.800 | #685301 |
| color.pineappleContrasted.900 | #504001 |
| color.pumpkin.50 | #FFEEDF |
| color.pumpkin.100 | #FFDDBE |
| color.pumpkin.200 | #FFCD9E |
| color.pumpkin.300 | #FFB267 |
| color.pumpkin.400 | #F59A33 |
| color.pumpkin.500 | #E68800 |
| color.pumpkin.600 | #CB7600 |
| color.pumpkin.700 | #BD6F00 |
| color.pumpkin.800 | #935500 |
| color.pumpkin.900 | #784400 |
| color.pumpkinContrasted.50 | #FFEEDF |
| color.pumpkinContrasted.100 | #FFDDBE |
| color.pumpkinContrasted.200 | #FFCD9E |
| color.pumpkinContrasted.300 | #FFB267 |
| color.pumpkinContrasted.400 | #F59A33 |
| color.pumpkinContrasted.500 | #E68800 |
| color.pumpkinContrasted.600 | #CB7600 |
| color.pumpkinContrasted.700 | #A15D02 |
| color.pumpkinContrasted.800 | #774401 |
| color.pumpkinContrasted.900 | #643800 |
| color.raspberry.50 | #FFE5EC |
| color.raspberry.100 | #FFD6E2 |
| color.raspberry.200 | #FFC2D4 |
| color.raspberry.300 | #FFABC5 |
| color.raspberry.400 | #FF8BB3 |
| color.raspberry.500 | #FA70A3 |
| color.raspberry.600 | #E54F8D |
| color.raspberry.700 | #BA3A6F |
| color.raspberry.800 | #8F2954 |
| color.raspberry.900 | #6E2040 |
| color.watermelon.50 | #FFEDEC |
| color.watermelon.100 | #FFDBD9 |
| color.watermelon.200 | #FFC9C7 |
| color.watermelon.300 | #FFADAB |
| color.watermelon.400 | #FF8F8E |
| color.watermelon.500 | #FF7275 |
| color.watermelon.600 | #EF515C |
| color.watermelon.700 | #C03A43 |
| color.watermelon.800 | #942831 |
| color.watermelon.900 | #712025 |

# Accessibilité

## **Accessibilité**

Dans le cadre des recommandations sur l’accessibilité, nous avons travaillé à la création d’une grille de contraste. Cette dernière permet d’établir une liste de contrastes entre deux couleurs suffisamment bons pour être utilisés dans nos interfaces.

Cette grille à pour but d’aider les designers lors de la conception, notamment des composants et est valable pour l’ensemble des couleurs “Product” ce qui garanti une homogénéité.

## Grilles

### **Neutral vs Product**

### **Product vs Product**

### Neutral vs Neutral

# Tokens

## Text

| Token | Valeur |
| --- | --- |
| `--pr-t-color-text` | Neutral 800 |
| `--pr-t-color-text-heading` | Neutral 900 |
| `--pr-t-color-text-subtle` | Neutral 600 |
| `--pr-t-color-text-highlight` | Neutral 900 |
| `--pr-t-color-text-reverse` | Neutral 0 |
| `--pr-t-color-text-success` | Success 700 |
| `--pr-t-color-text-warning` | Warning 700 |
| `--pr-t-color-text-critical` | Critical 700 |

## Input

| Token | Valeur |
| --- | --- |
| `--pr-t-color-input-background` | Neutral 0 |
| `--pr-t-color-input-background-critical` | Critical 50 |
| `--pr-t-color-input-background-disabled` | Neutral 50 |
| `--pr-t-color-input-border` | Neutral 300 |
| `--pr-t-color-input-border-hover` | Neutral 400 |
| `--pr-t-color-input-border-critical` | Critical 400 |
| `--pr-t-color-input-border-critical-hover` | Critical 600 |
| `--pr-t-color-input-text` | Neutral 800 |
| `--pr-t-color-input-text-placeholder` | Neutral 400 |
| `--pr-t-color-input-text-placeholder-critical` | Critical 400 |
| `--pr-t-color-input-text-suffix` | Neutral 600 |
| `--pr-t-color-input-text-disabled` | Neutral 700 |
| `--pr-t-color-input-icon` | Neutral 600 |
| `--pr-t-color-input-icon-disabled` | Neutral 500 |
