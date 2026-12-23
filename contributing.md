# Contributing to Lucca Front

English is the main language used to debate, provide feedback and discuss features, please use it by default.

- [Before you start](#before-you-start)
- [Naming](#naming)
- [Architecture](#architecture)
- [Developer eXperience](#dx)
- [Pull requests](#pull-requests)

## <a name="before-you-start"></a> Before you start

Some changes need a quick discussion with the Prisme team before any code is written. A few minutes upfront saves a pull request that gets rejected or rewritten.

**Talk to us first** when you plan:

- a new component or a new variant;
- a change in a visible behavior or interaction;
- a new public API or a cross-cutting mechanism;
- an evolution of a legacy component, rather than a migration to its replacement.

Reach out to the Prisme team, or open a GitHub issue if the need has to be tracked or prioritized.

**Go straight to the pull request**, as long as neither the API nor the rendering changes, for:

- a fix for a bug met in a product;
- a task belonging to an already scoped Lucca technical project;
- an alignment on a Figma mockup validated by the Prisme team;
- an accessibility fix with no visual change;
- an internal refactoring or optimization;
- documentation, stories, tests or translations;
- tooling (CI, lint, scripts, skills).

This matters even more with an AI agent: it goes straight to a solution without knowing about ongoing discussions with other teams, so give it the context you gathered.

When in doubt, ask.

## <a name="naming"></a> Naming

We're using Angular's standard for naming, which includes:

- Classes, interfaces, types and enums must use `PascalCase` for their name.
- Static constants must use `UPPER_CASE` for their name.
- Variables, functions and class fields must use `camelCase` for their name.
- Variable and fields must be named in a way that makes it easy to understand what they do, naming an important variable `a` is not accepted for instance.
- Component inputs must never collide with an existing native input on their host.

You can read a very detailed version of that here: https://google.github.io/styleguide/tsguide.html

## <a name="architecture"></a> Architecture

### Files organization:

When creating new components, they should be placed in the right folder, as each folder is its own library entrypoint, and thus bundle.

If you're not sure about where to put a given feature, don't hesitate to reach to the team to ask using an issue.

### Code architecture

It's hard to properly describe how things are organized but let's try.

Overall, you should always avoid heavily coupling business code from "dumb" design system components, a good example of that being simple-select and multi-select providing the base,
dumb version of what a select should be. Then, directives are here to provide them everything they need to connect to Lucca's APIs.

Keep things simple as much as possible and make sure everything is working fine when being used with a keyboard, because accessibility is a priority.

🖊️ WIP

## <a name="dx"></a> Developer eXperience

For a component to be used, it must be easy to use. Always prefer keeping the hard, complex part on our end so developers can enjoy using components.

This includes, but not only:

- Always use the `luBooleanAttribute` transform when creating an input that should take boolean, to make it easier to use for everyone. It reads `undefined` as `false`.
- Boolean inputs must default to `false`: name them after the behavior they enable, so that omitting the attribute gives the default behavior (`hiddenLabel`, not `showLabel` defaulting to `true`). A boolean attribute can't be turned off from a template without a binding (`<lu-x hiddenLabel>` works, `<lu-x [showLabel]="false">` is needed otherwise).
- Using meaningful input names, common names such as `config`, `param`, etc must be avoided and they're too generic, consumers need to know what your input does!
- Reusing existing names for existing concepts: check the [property names directory](docs/property-names.md) before naming an input.
- Properly typings inputs, using union strings when necessary, to provide code completion, this can also be done with a trailing `| string` that will make it become a list of suggestions instead.
- Always use `luNumberAttribute`/`luOptionalNumberAttribute` transform when creating an input that should take numbers, to make it easier to use for everyone.

Overall, ask yourself: would I want to use this component, that input? Before deciding on it, because if you don't want to use it due to how it's exposed, neither will the consumers.

Finally, make sure you provide the right inputs and outputs for your component before releasing it, because once it's released, any change to its interface contract will result in a breaking change and nobody likes breaking changes.

## <a name="browser-support"></a> Browser support

Lucca Front follows [Angular's browser support](https://angular.dev/reference/versions#browser-support): the browsers in the *Baseline widely available* set. Lucca's commitment to its customers, [Quels sont les navigateurs et OS mobiles compatibles avec les applications Lucca ?](https://support.luccasoftware.com/s/article/quels-sont-les-navigateurs-et-os-mobiles-compatibles-avec-les-applications-lucca?language=fr) (in French), is based on the same policy.

- A CSS or JavaScript feature that is *Baseline widely available* can be used freely.
- A feature that is only *Baseline newly available*, or not Baseline at all, is allowed as a progressive enhancement only: the component must stay usable and fully styled without it.
- A browser ignores a whole at-rule it does not know (`@scope`, for instance): a component whose base style lives in such a block shows up unstyled.
- Check the status on the feature's MDN page or on [webstatus.dev](https://webstatus.dev), and say so in the pull request when you rely on a recent feature.

## <a name="pull-requests"></a> Pull requests

Many contributions are now written with the help of AI agents. That is fine, but it changes what we need from you by the time the pull request reaches us.

- **Keep the description short.** It is read by humans: one sentence for a simple change, and no restating of the diff, reviewers have it in front of them. Read what your agent wrote before submitting. In the templates, the first block feeds the changelog and deeper context goes after the separator; the `-----` separators are parsed by our bot, keep them.
- **Understand what you are sending.** You should be able to explain every change in your pull request, and why it is there. Understanding the context you are working in often unlocks a better approach than the first one an agent finds.
- **Review your own diff first.** Read the "Files changed" tab and leave an inline comment wherever a reviewer would ask "why?". Two or three are enough, and they beat a paragraph in the description because they sit where the question arises. It is also the cheapest way to catch what an agent did on the side, and if you cannot annotate a passage you probably should not send it yet.
- **Check a fix before opening it.** Run `/recette-pr-fix` in Claude Code: in about 30 seconds it lints and tests what you changed, checks that your test fails without the fix, and lists what to watch. Once the PR is open, it posts before/after captures from the Storybook previews. In Claude Code, opening a fix PR is refused until the recette has run on the branch; to waive it on purpose (urgent hotfix, broken CI), ask Claude to skip it and say why. Without Claude Code, the main checks run by hand: `node .claude/skills/recette-pr-fix/scripts/branch-context.mjs`, then `node .claude/skills/recette-pr-fix/scripts/regression-check.mjs --base origin/master` (or the base the first script reports). Then open the PR with the bugfix template, which holds the recette checklist: GitHub only applies it when you add `&template=bugfix.md` to the URL of the "Open a pull request" page (`…/compare/master...<branch>?expand=1`), or with `gh pr create --template bugfix.md`.
- **Check a feature before marking it as ready.** A feature pull request can be opened as a draft early, to move forward step by step. Before marking it as ready, run `/recette-pr-feature` in Claude Code: it checks the public API contract (JSDoc, transforms, naming against the [property names glossary](docs/property-names.md)), the wiring of a new component, and whether LuccaSA applications use what changes. Once the PR is open, it posts captures of each new variant from the Storybook preview. Without Claude Code, the contract and wiring checks run by hand: `node .claude/skills/recette-pr-feature/scripts/feature-context.mjs`. Open the PR with the feature template (`&template=feature.md`, or `gh pr create --template feature.md`).

### Draft or ready for review

Draft pull requests are not reviewed. Mark yours as ready when:

- you have reviewed your own diff and can explain every change, including AI-generated code;
- the description is filled in: what changes, and why;
- the CI passes;
- a story or a visual proof shows the change, if it is visible.

Copilot reviews drafts automatically: address its comments before marking yours as ready.

A pull request marked as ready without meeting these criteria goes back to draft.

### For reviewers

Each part of the repository has its code owners (see `CODEOWNERS`). In the "Files changed" tab, filter on "Only files owned by you" to focus on your part of the review.

### When we close a pull request

We close a pull request, with a comment explaining why, when:

- it needed a discussion beforehand ([Before you start](#before-you-start)) and the team does not agree with the approach;
- it does not follow the Prisme guidelines or the quality standards of this repository;
- it duplicates an existing component or API;
- its author has not been active for 45 days after a change request;
- it is a draft with no activity for 45 days (the branch is kept).

### Branches, titles and commit messages

Fixes target `master`, features target the `release/X.Y` branch of the current cycle.

Name branches `type/kebab-case-description` (`fix/select-option-aria-disabled`), and write pull request titles as conventional commits in English, subject in the imperative: `fix(tooltip): do not reopen when a closing overlay refocuses the trigger`. Same types on both sides — `feat`, `fix`, `chore`, `docs`, `test`, `refactor` — and the scope is the entrypoint being touched. Pull requests are squash-merged, so the title becomes the commit message kept in the history.

Release pull requests, and those synchronizing `master` and `release/X.Y` (name those `chore/sync-21.4.1-to-22.0`), are merged with a merge commit, never squashed: squashing flattens the history shared by both branches, and the same changes come back on the next merge. Their title never becomes a commit message, so it is not bound to the convention above.
