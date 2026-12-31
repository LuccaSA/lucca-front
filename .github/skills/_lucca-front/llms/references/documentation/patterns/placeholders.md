# Placeholders

# Content

## Règles générales

Le placeholder n'est pas un substitut au label. 

Le Label reste l'élément principal pour identifier un champ de formulaire.

### **Cas d'utilisation**

* Pour indiquer un **format attendu** (exemples : 01 23 45 67 89, JJ/MM/AAAA)
* Pour donner un **exemple de saisie** (exemple : mdupont@monentreprise.com)
* Nous ne l’utilisons pas pour indiquer une action à l’utilisateur. Nous évitons ainsi une surcharge visuelle des formulaires avec des placeholders inutiles.
* **Exception :** les champs Select intègrent « Sélectionner… » pour les différencier des champs de saisie libre. Seul cas où un Select vide ne l'affiche pas : un SelectMultiple dont le champ vide vaut « tout » affiche un faux indicateur de sélection.

## Utilisation dans les composants

Chaque composant a sa propre règle, selon ce que l'utilisateur doit y saisir. Le placeholder y joue l'un des trois rôles définis plus haut : indiquer un format, donner un exemple, ou distinguer un Select d'un champ de saisie libre. En dehors de ces rôles, laissons le champ vide.

### Textfield

Un Textfield n'a pas de placeholder : son Label suffit à dire ce qu'il attend. Deux cas font exception. Une barre de recherche affiche « Rechercher » suivi du nom de la ressource, car elle n'a souvent pas de Label visible. Un champ d'adresse e-mail affiche un exemple, pour expliciter le format attendu.

- **Do** : Privilégions un Label explicite et laissons le champ vide.
- **Don't** : N'utilisons pas de Placeholder dans les Textfields.

- **Do** : Utilisons le Placeholder "Rechercher" suivi du nom de la ressource dans les barres de recherche.
- **Don't** : Le Placeholder est obligatoire dans les barres de recherche.
- **Do** : Utilisons un Placeholder dans les champs d’adresse e-mail pour expliciter le format attendu.

### Textarea

Un Textarea reste vide. Les consignes de rédaction, comme la longueur attendue ou le ton à adopter, vont dans le message d'aide : un placeholder disparaîtrait dès les premiers mots saisis, alors que l'utilisateur en a encore besoin.

- **Do** : Privilégions un Label explicite et laisser le champ vide.
- **Don't** : N'utilisons pas le Placeholder pour donner des instructions ou répéter le Label.

### RichTextfield

Comme le Textarea, le RichTextfield reste vide. Les consignes vont dans le message d'aide, qui reste visible pendant toute la rédaction.

- **Do** : Privilégions un Label explicite et laisser le champ vide.
- **Don't** : N'utilisons pas le Placeholder pour donner des instructions.

### Select

Le Select est la seule exception à la règle générale. **Le placeholder « Sélectionner… » est obligatoire** : il distingue le Select d'un champ de saisie libre et invite l'utilisateur à choisir une option. L'objet de la sélection, lui, est porté par le Label. 

Un seul cas remplace ce placeholder : un SelectMultiple dont le champ vide vaut « tout ». Il affiche alors un faux indicateur de sélection, par exemple « Toutes les qualifications ». Ce n'est pas un placeholder : c'est la valeur réelle du champ, qui ne restreint rien.

- **Do** : Utilisons seulement "Sélectionner…" comme Placeholder dans les Select.
- **Don't** : N’utilisons pas de Placeholder pour indiquer un état vide.
- **Don't** : N’indiquons pas l'objet de la sélection dans le Placeholder.
- **Don't** : N'omettons pas le Placeholder « Sélectionner… », il est obligatoire dans un Select, sauf quand un faux indicateur de sélection le remplace.

### DatePicker

Le placeholder est obligatoire dans un DatePicker. Il indique le format attendu, JJ/MM/AAAA, pour que l'utilisateur saisisse la date au clavier sans hésiter sur l'ordre du jour et du mois.

- **Do** : Utilisons un Placeholder pour indiquer le format attendu.
- **Don't** : Le Placeholder est obligatoire.

### DurationPicker

Le DurationPicker n'a pas de placeholder : sa structure suffit à indiquer le format. Le champ vide garde la lettre « h » entre les heures et les minutes. Quand le champ se répète sur l'interface, comme dans Lucca Feuilles de temps, la lettre peut disparaître pour alléger la lecture.

- **Do** : Utilisons un état vide sans Placeholder tout en conservant la lettre "h" entre les heures et les minutes.
- **Do** : Utilisons un état vide sans Placeholder sans la lettre "h" si le champ est redondant sur l'interface (Lucca Feuilles de temps par exemple).
- **Don't** : N'utilisons pas de Placeholder pour indiquer le format attendu.

### TimePicker

Le TimePicker n'a pas de placeholder. Son état vide affiche des tirets demi-cadratin à la place des heures et des minutes : la structure du champ indique déjà le format attendu.

- **Do** : Utilisons des tirets demi-cadratin pour représenter l'état vide.
- **Don't** : N'utilisons pas de Placeholder pour indiquer le format attendu.

### DateRangePicker

Le placeholder est obligatoire dans un DateRangePicker et reste toujours visible. Il indique le format attendu pour les deux dates de la plage.

- **Do** : Le Placeholder est obligatoire, il indique le format attendu.
- **Don't** : Ne masquons jamais le Placeholder dans un DateRangePicker.

### PhoneNumberField

Le placeholder est obligatoire dans un PhoneNumberField. Il indique le format attendu, qui varie selon le pays sélectionné.

- **Do** : Utilisons un Placeholder pour indiquer le format attendu
- **Don't** : Le Placeholder indiquant le format attendu est obligatoire.
