---
name: test-unit-writing
description: 'Génère des tests unitaires `*.spec.ts` (Vitest + TestBed) pour un composant, une directive, un service, un pipe ou une fonction/utilitaire de Lucca Front, en respectant les conventions du repo. Pour un composant ou une directive, évalue d’abord s’il mérite des tests et à quel niveau (spec unitaire, e2e Storybook, aucun).'
---

# Skill : test-unit-writing

Génère un fichier `*.spec.ts` à côté de la cible (composant, directive, service, pipe, fonction utilitaire), selon les conventions de test du repo et les bonnes pratiques d'[Angular](https://angular.dev/guide/testing).

Les tests sont **comportementaux** : ce que la cible garantit (valeur de retour, effet observable, contrat public). Tester un état ou une méthode publique « interne » est légitime quand c'est le point testable le plus direct (`form-field.component.spec.ts` appelle `formField()?.isInputRequired()`). La limite : ne jamais se coupler à un **détail d'implémentation volatil** (ordre d'appels privés, DOM interne non contractuel, propriété privée), qui casserait au premier refactor.

Seule exception : une logique privée **complexe** (calcul, parsing, algorithme à nombreuses branches) dont la couverture par l'API publique demanderait un setup disproportionné. La tester via la notation crochet (`component['computeRanges'](…)`, impossible sur un champ `#private`), sur ses entrées/sorties seulement, en justifiant ce choix dans un commentaire.

---

## Entrées attendues

Identifier avant de générer :

- **La cible** : fichier + symbole exporté à tester (`packages/ng/<entrypoint>/…` ou `packages/prisme/…`).
- **Son type** : fonction/utilitaire pure, pipe, service, directive, ou composant → détermine le pattern (voir plus bas).
- **Son contrat public** : inputs (`input()` / `input.required()`), outputs (`output()`), méthodes publiques, valeur de retour, effets de bord (HTTP, navigation, DOM, injection).
- **Les dépendances à fournir/mocker** : tokens d'injection, services, `LOCALE_ID`, `provideRouter`, `provideHttpClient`, translate services…
- **Les cas limites** : valeurs nulles/absentes, valeurs par défaut, états `disabled`/`required`/erreur, transitions d'état.

Si le contrat n'est pas clair, **lire le code source de la cible** avant d'écrire quoi que ce soit. Ne jamais inventer un input/output/méthode.

---

## Conventions

L'environnement (Vitest avec globals, happy-dom, `TZ=UTC`, `describe(MaCible.name, …)`) est décrit dans le `CLAUDE.md`. En plus :

- `vi` s'importe explicitement : `import { vi } from 'vitest';`.
- Fichier `<cible>.spec.ts` **à côté** du fichier testé, pas de dossier `__tests__`.
- Un test en plusieurs étapes se commente en `// Arrange` / `// Act` / `// Assert`.

---

## Choisir le pattern selon le type de cible

Partir du spec modèle du repo correspondant au type de cible, et reprendre son style.

| Cible | Pattern | Modèle |
|---|---|---|
| Fonction / utilitaire pure | Pas de `TestBed` : import, appel, assertion. Un `describe` imbriqué par fonction ; couvrir chaque branche et les cas limites (vide, null, défauts) | `packages/ng/multi-select/select.utils.spec.ts` |
| Pipe sans dépendance | `new MonPipe().transform(…)` | `packages/ng/core/translate/intl-params.pipe.spec.ts` |
| Pipe avec injection (token, `LOCALE_ID`) | Dans le template d'un host component (voir Composant), lire `nativeElement.textContent` | `packages/ng/user/display/user-display.pipe.spec.ts` |
| Service | `TestBed.configureTestingModule` + `TestBed.inject` ; dépendances mockées en `useValue` + `vi.fn()` ; Observables via `subscribe` ou `await vi.waitFor(…)` | `packages/ng/title/title.service.spec.ts` |
| Service HTTP | `provideHttpClient()` + `provideHttpClientTesting()`, réponses pilotées par `HttpTestingController`, `verify()` en `afterEach` | `packages/ng/core-select/user/user-homonym.service.spec.ts` |
| Composant, directive | Host component, voir ci-dessous (après le tri) | `form-field.component.spec.ts`, `portal.directive.spec.ts` |

### Composant

Avant d'écrire, passer par le tri (§« Composants et directives : évaluer avant d'écrire »).

Le pattern canonique du repo est un **host component wrapper** qui pilote la cible via ses inputs et un template, puis on inspecte l'état ou le DOM. Pour les inputs signal, utiliser `fixture.componentRef.setInput('name', value)` — **jamais** en affectant la propriété directement.

```typescript
import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { MyComponent } from './my.component';

@Component({
	selector: 'lu-my-test',
	imports: [MyComponent],
	template: `<lu-my [label]="label()" />`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class HostComponent {
	// input() sur le host : c'est lui que `fixture.componentRef.setInput` pilote
	label = input('hello');
	cmp = viewChild.required(MyComponent);
}

describe(MyComponent.name, () => {
	let fixture: ComponentFixture<HostComponent>;

	beforeEach(() => {
		TestBed.configureTestingModule({ imports: [HostComponent] });
		fixture = TestBed.createComponent(HostComponent);
	});

	it('should render the label', () => {
		// Act
		fixture.detectChanges();
		// Assert
		expect((fixture.nativeElement as HTMLElement).textContent).toContain('hello');
	});

	it('should react to an input change', async () => {
		// Arrange
		fixture.detectChanges();
		// Act
		fixture.componentRef.setInput('label', 'world'); // input du host, propagé à lu-my via le template
		fixture.detectChanges();
		// Assert
		await vi.waitFor(() => expect((fixture.nativeElement as HTMLElement).textContent).toContain('world'));
	});
});
```

Notes composant :

- Requêtes DOM : `(fixture.nativeElement as HTMLElement).querySelector('[data-testid="…"]')`, ou `fixture.debugElement.query(By.css(…))`. Préférer les sélecteurs de rôle/`data-testid` aux classes CSS internes.
- Après une mutation : `fixture.detectChanges()`. Pour l'asynchrone : `await fixture.whenStable()`, `await vi.waitFor(() => …)`, ou `fakeAsync` + `tick()` quand il faut contrôler le temps (timers, debounce). Modèle `fakeAsync` : `packages/ng/date2/date-input/date-input.component.spec.ts`.
- Formulaires : monter la cible avec un `FormControl` dans le host (`ReactiveFormsModule`) et asserter `formControl.value` / `formControl.errors` (voir `form-field.component.spec.ts`, `date-input.component.spec.ts`).
- Pour des scénarios orientés interaction/accessibilité, `@testing-library/angular` (`render`, `screen`), `@testing-library/user-event` (`userEvent`) et `jest-axe` (`axe`) sont disponibles (voir `packages/ng/api/api.spec.ts`).
- **Directive** : même principe, un host applique la directive et on vérifie son effet sur le DOM ou le host (`packages/prisme/core/portal/portal.directive.spec.ts`).

---

## Composants et directives : évaluer avant d'écrire

Cette section s'applique **uniquement aux composants et aux directives**. Les fonctions, pipes et services suivent directement le workflow.

Tous les composants et toutes les directives ne méritent pas un spec. Un test coûte en maintenance : il doit protéger un comportement qui peut réellement casser. Avant de générer quoi que ce soit, **trier la cible, présenter un plan à l'utilisateur et attendre sa validation**.

### 1. Vérifier l'existant

- Spec voisin (`<cible>.spec.ts`, ou spec thématique comme `panel.component.group-toggle.spec.ts`) : le compléter plutôt qu'en créer un second qui doublonne.
- Tests e2e Storybook dans `stories/e2e/<composant>/` : ne pas réasserter en unitaire ce qu'un `play` couvre déjà.
- Statut de cycle de vie : `@deprecated` dans le source, `docs/life-cycle.md`. Une cible dépréciée ne reçoit pas de nouveaux tests, sauf pour verrouiller un fix en cours.

### 2. Critères qui justifient un test

Un test est justifié si la cible coche **au moins un** critère. Chaque cas de test proposé doit se rattacher à l'un d'eux.

1. **Transformation de valeur** : `ControlValueAccessor` qui convertit la saisie, parsing, formatage, validators (téléphone, plage horaire, multilangue, dates, nombres).
2. **État non trivial** : sélection, groupes, select-all, transitions d'état, valeur dérivée de plusieurs inputs, navigation clavier calculée.
3. **Lib tierce encapsulée** (lexical, libphonenumber…) : tester **notre** contrat autour de la lib, pas la lib elle-même. Ces tests protègent les montées de version.
4. **Historique de bugs** : un fix passé sur la cible est une régression à verrouiller. Vérifier avec :

   ```bash
   git log --format='%h %s' -- <fichiers de la cible> | grep -iE '^[0-9a-f]+ (fix[(:!]|\[[^]]+\] *fix\b)'
   ```

   `<fichiers de la cible>` désigne ses propres fichiers (`.ts`, template, `.scss`), ou son dossier quand elle en a un dédié (`packages/ng/core-select/api/`, `packages/prisme/…`), jamais l'entrypoint entier : un fix sur un composant voisin ne qualifie pas la cible. Lire les commits remontés pour confirmer que le fix porte bien sur elle.

5. **Connexion à une API** : construction des paramètres de requête, pagination, reset du clue, gestion des réponses vides ou en erreur (directives `core-select/api`, `users`, `establishments`…). Mocker le HTTP avec `HttpTestingController` (pattern « Service HTTP »).
6. **Contrat d'accessibilité** : attributs sémantiques posés ou calculés par la cible — `role`, `aria-expanded`, `aria-disabled`, `aria-selected`, `aria-describedby`, nom accessible (`aria-label`, `aria-labelledby`), `tabindex`. Une régression ici casse les lecteurs d'écran sans aucun signal visuel, et la story QA ne l'asserte pas.

Le nombre de consommateurs (select, form-field, file-upload…) ne suffit pas seul : il augmente la priorité d'une cible qui coche déjà un critère.

### 3. Ce qu'on ne teste pas

- **Présentation pure** : inputs qui ne font que poser des classes CSS ou des attributs visuels (`mod-*`, `palette-*`, taille, variante). La story QA (`stories/qa/`) couvre ce rendu. Ne s'applique pas aux attributs sémantiques ou ARIA, qui relèvent du critère 6.
- **Wrapper fin** qui délègue à un composant déjà testé, sans logique propre.
- **Directive de marquage** : porteuse d'un `TemplateRef` (`panel-header-template`, `displayer`…), alias de sélecteur ou héritage sans surcharge (`simple-select/api/api.directive.ts`), lien stylé (`breadcrumbs-link`…).
- **Cible dépréciée** (voir §1).
- Le comportement d'Angular, du CDK ou d'une lib tierce en tant que tel.

Quand la cible ne coche aucun critère, le dire à l'utilisateur avec la justification plutôt que de produire un smoke test pour la forme.

### 4. Choisir le niveau

| Ce qu'on vérifie | Niveau |
|---|---|
| Valeur entrée → valeur sortie, validators, état dérivé, logique pure | spec Vitest (ce skill) |
| Attributs ARIA et `role` en fonction des inputs et de l'état | spec Vitest (ce skill) |
| Interaction clavier/souris réelle, focus, overlay CDK, `contenteditable`, a11y en navigateur | e2e Storybook (skill `test-e2e-writing`) |
| Rendu visuel, variantes de style | story QA, pas de test |

happy-dom ne fait ni layout ni positionnement, et gère mal le focus et `contenteditable` : un scénario qui en dépend va en e2e. Pour un composant qui encapsule une lib lourde (ex. `rich-text-input` et lexical), tester en unitaire les formatters, plugins et utils extraits, et laisser le composant monté à l'e2e.

### 5. Présenter le plan

Avant d'écrire, présenter à l'utilisateur :

- **Verdict** : tester en unitaire, en e2e, les deux, ou ne pas tester, avec les critères cochés.
- **Couverture existante** : specs et `play` déjà présents.
- **Cas proposés** : une ligne par cas (`should …`), avec le critère rattaché et le niveau.
- **Hors périmètre** : ce qu'on choisit volontairement de ne pas tester, et pourquoi.

Viser peu de cas ciblés : un cas par comportement à risque, pas un cas par input. Écrire seulement après validation ; renvoyer les cas e2e vers `test-e2e-writing`.

---

## Workflow

1. **Lire la cible** et identifier les entrées ci-dessus.
2. **Composant ou directive : évaluer** (section précédente). Si aucun critère n'est coché, s'arrêter et le dire.
3. **Lister les cas** : nominal, chaque branche, valeurs par défaut, cas limites (null/vide), transitions d'état, erreurs. Peu de tests ciblés. Pour un composant ou une directive, présenter le plan et **attendre la validation**.
4. **Écrire le `*.spec.ts`** avec le pattern adapté. Un import qui croise un autre entrypoint passe par `@lucca-front/ng/<name>`, jamais en relatif.
5. **Exécuter** `npx vitest run <chemin>` et corriger jusqu'au vert.

---

## Règles

1. Un test = un comportement observable, nommé `it('should …')`.
2. Assertions explicites (`toEqual`, `toBe`, `toHaveBeenCalledWith`…), jamais un simple `toBeTruthy` quand une valeur précise est attendue.
3. Ne pas configurer le `TestBed` après `createComponent`.
4. Mocker les dépendances externes (HTTP, services Lucca, tokens) : ni réseau, ni I/O réelles. Aucune fuite d'état entre tests (`beforeEach`).
5. Dates déterministes en UTC (`new Date('2024-01-01T00:00:00.000Z')`).
6. Ne pas éditer de traductions ni de code de production pour « faire passer » un test : si la cible a un bug, le signaler.
