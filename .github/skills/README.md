# Lucca Front skills

Skills help AI agents (Claude Code, Copilot…) work on projects that use Lucca Front. Install them in your project with [APM](https://microsoft.github.io/apm/) by adding their path to your `apm.yml`, then run `apm install`.

```yaml
dependencies:
  apm:
    - LuccaSA/lucca-front/.github/skills/lucca-front
    - LuccaSA/lucca-front/.github/skills/lucca-front-deprecated-resolver
```

## Recommended for every project

| Skill | What it does |
|---|---|
| [`lucca-front`](lucca-front/SKILL.md) | Before the agent writes or changes code using `lu-*`, `luX` or `pr-*`, it reads the documentation shipped with your installed `@lucca-front/ng` (`node_modules/@lucca-front/ng/llms.txt`): component APIs, examples, deprecations, CSS tokens, design guidelines. Install it once, without a ref: it works for every version. |

## Migrations

Install them when you need them, and remove them once the migration is done. A `lucca-front-migrate-*` row ends with the path to install, pinned on a release tag.

| Skill | What it does |
|---|---|
| [`lucca-front-migrate-22`](lucca-front-migrate-22/SKILL.md) | Migrates your project from Lucca Front 21.x to 22.x (breaking release): runs the official schematics, then handles what they leave (palettes, file upload, activity feed, select panel, strict/readonly/signals). Install: `LuccaSA/lucca-front/.github/skills/lucca-front-migrate-22#v22.1.3`. |
| [`lucca-front-migrate-22-1`](lucca-front-migrate-22-1/SKILL.md) | Migrates your project from Lucca Front 22.0.x to 22.1.x (fancy box SVG rendering and renamed inputs, removed `USER_POPOVER_IS_ACTIVATED`). Install: `LuccaSA/lucca-front/.github/skills/lucca-front-migrate-22-1#v22.1.3`. |
| [`lucca-front-migrate-22-2`](lucca-front-migrate-22-2/SKILL.md) | Migrates your project from Lucca Front 22.1.x to 22.2.x (text sizes, deprecated `.label` with the `lu-label` schematic, `.menu` to horizontal navigation, deprecated `.textfield` with the `textfield` skill). Install: `LuccaSA/lucca-front/.github/skills/lucca-front-migrate-22-2#v22.2.0`. |
| [`lucca-front-deprecated-resolver`](lucca-front-deprecated-resolver/SKILL.md) | Finds the APIs marked `@deprecated` in your project (NgModules, components, inputs, services, tokens) and migrates them. |
| [`lf-select-migration`](lf-select-migration/SKILL.md) | Moves your app off the deprecated selects (`lu-select`, `lu-api-select`, `lu-user-select`…) to `lu-simple-select` / `lu-multi-select`, without changing what the back end receives. |
| [`textfield`](deprecated-components/textfield/SKILL.md) | Replaces the deprecated textfield with `lu-form-field`, `lu-text-input`, `lu-textarea-input` and `lu-inline-message` where the rendering stays the same, and reports the cases left untouched. Path: `.github/skills/deprecated-components/textfield`. |
| [`checkbox-switch`](deprecated-components/checkbox-switch/SKILL.md) | Replaces the deprecated checkbox, switch and radio (`.checkbox`, `.switch`, `.radio`) with `lu-checkbox-input`, `lu-switch-input` and `lu-radio-group-input`: runs the `lu-checkbox-switch` schematic for the first two, then handles what its report left aside (missing labels, fields without a form control, SCSS overrides). Radios are migrated group by group, without a schematic. Path: `.github/skills/deprecated-components/checkbox-switch`. |
| [`label`](deprecated-components/label/SKILL.md) | Replaces the deprecated label (`.label`) with `lu-numeric-badge`, `lu-status-badge` or `lu-tag`, following the Prisme guidelines: runs the `lu-label` schematic (LF 22.2+), then reviews its report and the SCSS overrides. Path: `.github/skills/deprecated-components/label`. |

Each skill folder has an `apm.yml`, so `apm deps list` shows its version and description.

## Not for consumer projects

- The repository root (`LuccaSA/lucca-front` without a path) — the internal AI setup of this repo: SCSS rules and contributor skills. Install only `.github/skills/<name>` paths.
- `_lucca-front/` — generated documentation, shipped in the npm package. Never install it with APM. See [scripts/generate-skills](../../scripts/generate-skills/README.md).

## Questions or ideas

Open an issue on [LuccaSA/lucca-front](https://github.com/LuccaSA/lucca-front/issues) or ask the Prisme team.
