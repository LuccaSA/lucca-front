# legal-entity-establishment

## 2026-11-04 — Legal entities fold their establishments behind a disclosure

Status: accepted

**Context** — A single multi-select has to list legal entities and their establishments, so that a legal entity can be selected as a rule covering its future establishments. The guideline offers two renderings: establishments always visible under their legal entity, or folded behind a chevron.

**Decision** — Establishments are folded, following the combobox pattern with a tree popup. A legal-entity row is a `treeitem` that expands and collapses its own establishments, collapsed by default, and a search expands the legal entities whose establishment matches the clue. The chevron is a mouse affordance only: the row itself carries `aria-expanded`, and the keyboard folds it.

**Consequences** — No disclosure exists anywhere in the select stack today, so this is net-new across three published entrypoints. `lu-listbox-option` gains `collapsable`, an `expanded` model and a decorative chevron; `lu-listbox` gains `collapsable`, under which an option with nothing to fold keeps an empty chevron slot, so every checkbox of a level lines up. The combobox announces its popup as a `tree` — departments included, which render one too — and the tree exposes its selection with `aria-selected` alone. Rows carry `aria-level`, `aria-posinset` and `aria-setsize`: establishments are fetched on unfold and legal entities page by page, so assistive technologies cannot count them from the DOM. The keyboard follows the tree pattern, with the arrow keys left to the caret while a clue is typed: ArrowRight unfolds a row, then moves to its first child; ArrowLeft folds it, or moves from a child to its parent. `lu-simple-select` renders the same tree components for departments, so whatever changes in them reaches it too. Establishments are no longer loaded with the legal entities, which is what makes the fetch decision below necessary.

**Rejected options** — Always-nested rendering needs no new primitive — `lu-multi-select` already renders a selectable, checkbox-bearing parent row with nested children for `departments` — but it loads every establishment of every legal entity up front, which is unusable for the organizations this field exists for. A listbox with groups cannot express this list: a listbox group neither expands nor gets selected, and a legal entity does both. A chevron rendered as a button with its own accessible name cannot be reached either: the focus never leaves the combobox, so that button stays out of keyboard reach, and it nests an interactive control inside a row.

**Sources** — [Guideline](https://app.notion.com/p/luccasoftware/Guideline-D-finir-un-p-rim-tre-fonctionnel-3dfd278ab26e808cbc6cc8c9fbedbfec) and [Spécifications — LegalUnitAndEtablishmentSelect](https://app.notion.com/p/40ed278ab26e80deade3c68e5e1dbd21) (Notion), [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) and [Tree View](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) patterns (WAI-ARIA APG).

## 2026-11-04 — Establishments fetched per legal entity, merged into the accumulated options

Status: accepted

**Context** — There is no combined endpoint and no establishment tree route, unlike departments: legal entities and establishments are two independent collections of the Lucca API, each paginated by cursor and without a sort, joined only by the legal entity each establishment references.

**Decision** — Two calls, combined on the client. The legal-entities call drives the top level, page by page as the list scrolls, and unfolding a legal entity fetches its establishments.

**Consequences** — The establishments of a legal entity are merged back into the accumulated option list rather than held in its row: the list a select accumulates is flat, and the hierarchy is only a view built over it. A legal entity is fetched once, however many times it is unfolded. Search needs a third query mode, which hits both collections at once (see 2026-11-24).

**Rejected options** — Holding each legal entity's establishments in its own row would have to make the tree generator reactive, which the select reads once when its panel opens. Asking the back end for a combined or tree-shaped route was not retained for this cycle.

## 2026-11-04 — No establishment count per legal entity, so no promotion to the rule

Status: superseded · see 2026-11-05, a rule shows its children checked

**Context** — Selecting every establishment of a legal entity should select the legal entity itself. That needs the number of establishments a legal entity holds, which no endpoint returns and no model carries; the only way today is to page through the whole legal entity.

**Decision** — Not implemented for now. The legal-entity checkbox carries three states derived from what is known locally: checked when the legal entity is selected as a rule, mixed when some of its establishments are selected, unchecked otherwise.

**Consequences** — A legal-entity row stays mixed even when every one of its establishments is checked, and promoting a complete set of establishments into the rule is out of scope, which a reviewer could otherwise read as a bug. The tri-state itself is unaffected: the count is only needed to promote a complete set of children into the rule, not to render a partial selection.

**Revisit if** — An endpoint or a model field exposes an establishment count per legal entity, or the back end gains the combined route set aside above.

## 2026-11-04 — The value is an object, and a mandatory field brings its own validator

Status: accepted

**Context** — A legal entity is a rule covering its future establishments and an establishment is an element covering only itself, so the published value has to tell the two apart. `lu-multi-select` publishes a flat `T[]` over a single option type.

**Decision** — The value becomes `{ legalEntities, establishments }`. A consumer that needs the field to be mandatory provides its own validator rather than relying on `Validators.required`.

**Consequences** — `Validators.required` silently passes on a plain object: Angular only treats `null` and an empty `length` or `size` as empty, so an empty selection validates while `lu-form-field` still shows the asterisk — hence the separate validator. `lu-multi-select` keeps working on a flat array internally: the directive only translates the two ends of the form-control contract, the value written in and the value published. It cannot be combined with `withSelectAll`, which rejects any value that is not an array: an incompatibility to document.

**Rejected options** — A discriminated-union array `(LegalEntity | Establishment)[]` keeps `Validators.required` working and the select untouched, needing only an option key that tells the two kinds apart — but it makes every consumer discriminate on each read.

## 2026-11-05 — A rule shows its children checked, and unchecking one breaks it

Status: accepted

**Context** — The specification settles two points: whether a legal entity ever follows from its establishments, and what clicking an establishment that a rule covers does.

**Decision** — Selecting a legal entity shows every establishment it holds as checked, without putting them in the value. Unchecking one breaks the rule: the legal entity leaves the selection and the establishments it covered enter it, the unchecked one excepted. A legal entity box stays empty while its establishments are checked one by one, however many of them are — there is no partial state.

**Consequences** — No tree renders a partially selected parent, departments included. `lu-listbox-option` keeps its `mixed` input, so a consumer can still bind it deliberately. A covered row stays active: the keyboard reaches it and Enter acts on it. Breaking a rule swaps two parts of the selection in a single update — the legal entity out, its other establishments in — rather than a selection followed by an unselection.

**Rejected options** — A covered row left inert makes a rule impossible to undo one establishment at a time, which the specification asks for. A partial box on the legal entity reads as a rule partly applied, which does not exist: the rule is set or it is not, and the establishments checked one by one are a separate fixed list. It could only be exposed through `aria-checked`, which VoiceOver does not announce on the active row of a combobox, while it does announce `aria-selected`.

**Sources** — [Spécifications — LegalUnitAndEtablishmentSelect](https://app.notion.com/p/40ed278ab26e80deade3c68e5e1dbd21) (Notion).

## 2026-11-05 — Unfolding is owned by the tree generator, not by the branch

Status: accepted

**Context** — The specification asks for three things a row cannot deliver on its own: an unfolded legal entity stays unfolded when the panel is closed and opened again, a row folded by hand during a search stays folded until the clue changes, and clearing a search gives every legal entity back the state it had before. A row is rebuilt every time the panel opens, so none of them survives there.

**Decision** — `TreeNode` carries `expanded`, which the tree generator fills from state it owns, and a row only reports what the user asks for. A generator that says nothing leaves the state to the chevron, kept in the row for as long as the panel lives, so a plain `[treeSelect]` keeps working.

**Consequences** — The directive holds the unfolded legal entities, a snapshot of them taken when a search begins and given back when it ends, and two sets of children: everything a legal entity holds, kept across searches, and what the current clue matched, which a search shows alone. A match unfolds a legal entity by adding it to the same set, so folding that row by hand simply removes it and nothing puts it back until the next clue — the two search rules fall out of one mechanism. A state change shows only when the options change too, since that is when the select rebuilds its tree.

**Rejected options** — Keeping the state in the row and letting the generator force it open means a row can never be folded against a generator that wants it open, which is exactly what a search has to allow.

## 2026-11-23 — Everything between a tree and its rows is presentational

Status: accepted

**Context** — WebKit exposes a `tree` only when every element between it and each of its `treeitem` rows is a `treeitem`, a `group` or presentational. It checks once, when the tree is created, and keeps the answer: one element without a role, even for the time of a loading state, and VoiceOver reads every row as a plain group, without its expanded state, its position or its selection.

**Decision** — Every element the select stack renders inside a tree, around or between its rows, is a `treeitem`, a `group` or carries `role="presentation"` — the loading message of `lu-listbox` included, since it is in the tree from its first render.

**Consequences** — A component or a wrapper added inside a tree later has to follow the same rule, or the whole tree degrades again in Safari. The loading message keeps its text for screen readers: `presentation` only drops the semantics of a `span`, which has none.

**Sources** — [Tree View pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) (WAI-ARIA APG).

## 2026-11-24 — A search queries both collections, in pages of 50

Status: accepted

**Context** — Searching the establishments alone leaves a legal entity out of the list whenever the clue matches its own name and none of its establishments: typing the name of a legal entity found nothing, which is the first thing anyone types in this field.

**Decision** — With a clue, both collections are searched: the legal entities whose own name matches, and the establishments whose name does, whose legal entities come along to hold them. The two lists are merged, a legal entity reached both ways showing up once. Pages hold 50 rows rather than the select's default 20.

**Consequences** — Each collection is walked with a cursor of its own, so a page is the last one only when both have run out — the one still holding rows keeps the list going alone, the other answering empty rather than serving its first page again. A legal entity matched by its name is listed for itself: unfolding it shows every establishment it holds, where one reached through a match shows the matched ones alone, and nothing unfolds it on its own since it may hold no match at all. Options are deduplicated when the children are spliced in, since the same legal entity can be reached from several pages of the same search. Fifty rows a page means fewer round-trips for the two searches and for the establishments of a legal entity, which are walked to the end.

**Rejected options** — Filtering the legal entities client-side over the pages already loaded only finds what the list happened to have reached. Asking the back end for a route searching both levels at once was not retained for this cycle, the same way the combined route was.

## 2026-11-24 — A rule is broken into the rows the branch shows, and nothing more

Status: accepted, superseded for searches by 2026-12-03

**Context** — A branch knows the children it displays: those loaded, and, during a search, those the clue matched. Two moments ask for more than that. Breaking a rule — the legal entity leaves, its establishments take its place — can only give back the establishments it has in hand: a rule covering Paris and Marseille, broken while a search shows Paris alone, gives back nothing and Marseille is dropped. Selecting a legal entity as a rule absorbs the establishments already picked under it the same way, so one preselected under a branch never unfolded stays in the value next to the rule that covers it.

**Decision** — Left as is. The branch acts on what it shows, and the complete membership of a rule is not resolved behind the user's back.

**Consequences** — Breaking a rule from a search is lossy as soon as the clue hides part of what the rule covered, and a rule can be published alongside an establishment it already covers, which reappears on its own when the rule is removed. Both are limits of a tree whose branches are loaded on demand, not of the swap itself: the complete membership is only knowable by asking the API for every establishment of the legal entity at the moment the selection changes.

**Revisit if** — The swap is worth making asynchronous: `TreeNode` would carry the rule's complete membership, filled by a generator that fetches it for the legal entities a search surfaces as selected, and the branch would read it instead of its displayed children.

## 2026-12-03 — A covered row cannot be unchecked while a clue is typed

Status: accepted

**Context** — Review of the 2026-11-24 entry: breaking a rule from a search silently drops the establishments the clue hides, and a scope field that loses values without showing them is not an acceptable limit, even for one cycle.

**Decision** — While a clue is typed, a row covered by a rule is disabled: it still reads as checked, but neither a click nor the keyboard can uncheck it. Clearing the search makes it actionable again, and the rule is then broken over every row the branch holds.

**Consequences** — Undoing a rule one establishment at a time is only possible outside a search, which keeps the 2026-11-05 decision whole there. The other half of the 2026-11-24 entry stands: selecting a rule only absorbs the establishments the branch holds, which is redundant rather than lossy. Any tree whose parent stands for its children gets the same behaviour, since the guard lives in the branch.

**Revisit if** — The complete membership of a rule becomes available, as described in the 2026-11-24 entry: the guard can then go.

## 2026-12-03 — Legal units are called legal entities

Status: accepted

**Context** — The product now names this level a legal entity, which is also the name the API has always used. The select was written against the earlier name, legal unit.

**Decision** — The select takes the new name everywhere it is not released yet: entrypoint, selector, classes, option kind, published value, labels and this record, whose earlier entries were reworded to match. The existing `core-select/legal-units` entrypoint and the establishments directive keep the old name for now.

**Consequences** — Two names coexist in Lucca Front until the older directives are migrated: renaming them is a breaking change, which belongs to a later release.

## 2026-12-07 — Options are the API's models, kept whole

Status: accepted

**Context** — Options were mapped to `{ kind, id, name }` objects, so the value handed back less than the API had sent, under names of the select's own, and a consumer needing another field had to fetch it again.

**Decision** — An option is the legal entity or the establishment exactly as the API returns it: nothing is mapped, trimmed or added, and the value publishes those same objects. No `kind` marks the level: an establishment always carries the reference to its legal entity and a legal entity never does, which `luIsEstablishmentOption` and `luIsLegalEntityOption` read.

**Consequences** — A legal entity is labelled by `legalName` and an establishment by `name`, so the directive installs its own option renderer, the default one reading `name` only. The option key still qualifies the id with the level, since the two collections may share ids. The types declare only the fields the select reads; every other field is there at runtime.

## 2026-12-08 — A folded legal entity counts the establishments selected under it

Status: accepted

**Context** — Review: once a legal entity is folded, nothing in the list tells that establishments are selected under it, and the user has to unfold every row to find them back.

**Decision** — A folded row shows a numeric badge with the number of rows it holds that are selected, and no badge once unfolded, where they show for themselves, nor when the row is a selected rule. Establishments are fetched on unfold, so the selected ones are often not in the tree yet: the count asks the tree generator, through an optional `isDescendant`, whether a selected option sits under the row, and the directive answers from the establishment's reference to its legal entity. A generator without it falls back on the children it holds.

**Consequences** — The badge is hidden from assistive technologies, which read the count from a masked text of the row. Any collapsable tree gets the badge, since it lives in the branch.

## 2026-12-08 — Unfolding shows the loading row of the listbox

Status: accepted

**Context** — Review: unfolding a legal entity showed nothing until its establishments came back, which reads as an empty branch on a slow network.

**Decision** — A tree node may say its children are `loading`. An unfolded branch then shows, where they will appear, the same inert skeleton row the listbox shows while a page loads. The directive flags a legal entity while its establishments are on their way, and clears it when they come back or the request fails.

## 2026-12-08 — The same restrictions as the establishments directive

Status: accepted

**Context** — Review: the select must honour the operations a product restricts its scope fields with, as the other API selects do.

**Decision** — The directive takes `operationIds`, `uniqueOperationIds`, `appInstanceId` and `filters`, sent as `operations`, `uniqueOperations`, `appInstanceId` and as-is on every request: the list, both halves of a search and the establishments of an unfolded legal entity. Establishments fetched under other restrictions are dropped when they change, rather than kept across them like they are across searches.

**Revisit if** — The v5 collections name these filters differently: the inputs stay, only the query params change.
