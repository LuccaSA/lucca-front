# Migrations Lucca Front

> Codemods exécutables via `ng generate @lucca-front/ng:<nom>`. Ils réécrivent automatiquement le code (templates, SCSS, imports) pour absorber un changement d'API, là où le changelog par composant ne fait que **décrire** le changement.
> Source : `packages/ng/schematics/collection.json`. Liste cumulative.
> Guidance prose (étapes manuelles, contexte) : `./documentation/deprecated/deprecated.md`.

## 🆕 Nouveaux codemods depuis v22.1.4

À envisager en montant **vers** cette version :

| Codemod | Commande | Effet |
|---------|----------|-------|
| lu-callout | `ng generate @lucca-front/ng:lu-callout` | Replace HTML callouts (.callout) with lu-callout, and write a migration report |
| lu-card | `ng generate @lucca-front/ng:lu-card` | Replace the deprecated lu-resource-card with lu-card, and write a migration report |
| lu-checkbox-switch | `ng generate @lucca-front/ng:lu-checkbox-switch` | Replace the deprecated .checkbox and .switch with lu-checkbox-input and lu-switch-input in a lu-form-field, and write a migration report |
| lu-label | `ng generate @lucca-front/ng:lu-label` | Replace the deprecated .label with lu-numeric-badge, lu-status-badge or lu-tag, and write a migration report |
| lu-link | `ng generate @lucca-front/ng:lu-link` | Replace HTML links (.link) with the luLink component, and write a migration report |
| lu-skeleton | `ng generate @lucca-front/ng:lu-skeleton` | Migrate HTML skeletons to lu-skeleton-text and lu-skeleton-shape, and write a migration report |
| menu | `ng generate @lucca-front/ng:menu` | Migrate the deprecated .menu classes to .horizontalNavigation. |
| no-value | `ng generate @lucca-front/ng:no-value` | Replace the dashes of empty Lucca Front table cells with the lu-no-value component |
| reorder | `ng generate @lucca-front/ng:reorder` | Make cdkDropList lists accessible with luReorder: keyboard and menu moves, announcements |
| text-size | `ng generate @lucca-front/ng:text-size` | Replace the deprecated .(pr-)u-textXS~XXXL utilities with the body and heading utilities, and write a migration report |

## Catalogue complet (cumulatif)

| Codemod | Commande | Effet | Introduit |
|---------|----------|-------|-----------|
| alignment-utilities | `ng generate @lucca-front/ng:alignment-utilities` | Replace alignment utilities tokens. | 21.0.1 |
| cdn-urls | `ng generate @lucca-front/ng:cdn-urls` | Replace cdn urls with their new location | 19.2 |
| class-prefix | `ng generate @lucca-front/ng:class-prefix` | Add pr- prefix to all utility classes | 20.2 |
| color-text | `ng generate @lucca-front/ng:color-text` | Replace color text tokens. | 21.0 |
| deprecated-resolver | `ng generate @lucca-front/ng:deprecated-resolver` | Migrate deprecated NgModules, types and input output, and write a report of what is left to migrate by hand. | 21.3 |
| file-upload | `ng generate @lucca-front/ng:file-upload` | Migrate file upload usages: size default, FileEntry rendering and fileEntryDisplayWrapper | 22.0.3 |
| lu-button | `ng generate @lucca-front/ng:lu-button` | Migrate CSS-only buttons to the new luButton component | 20.1 |
| lu-callout | `ng generate @lucca-front/ng:lu-callout` | Replace HTML callouts (.callout) with lu-callout, and write a migration report | — |
| lu-card | `ng generate @lucca-front/ng:lu-card` | Replace the deprecated lu-resource-card with lu-card, and write a migration report | — |
| lu-checkbox-switch | `ng generate @lucca-front/ng:lu-checkbox-switch` | Replace the deprecated .checkbox and .switch with lu-checkbox-input and lu-switch-input in a lu-form-field, and write a migration report | — |
| lu-container | `ng generate @lucca-front/ng:lu-container` | Migrate HTML container to the new lu-container component | 21.1 |
| lu-grid | `ng generate @lucca-front/ng:lu-grid` | Migrate HTML grid to the new lu-grid component | 21.3 |
| lu-icon | `ng generate @lucca-front/ng:lu-icon` | Migrate HTML icons to the new lu-icon component | 20.1 |
| lu-label | `ng generate @lucca-front/ng:lu-label` | Replace the deprecated .label with lu-numeric-badge, lu-status-badge or lu-tag, and write a migration report | 22.2 |
| lu-link | `ng generate @lucca-front/ng:lu-link` | Replace HTML links (.link) with the luLink component, and write a migration report | — |
| lu-loading | `ng generate @lucca-front/ng:lu-loading` | Migrate HTML loading to the new lu-loading component | 21.1 |
| lu-select | `ng generate @lucca-front/ng:lu-select` | Migrate lu-select into lu-simple-select and lu-multiple-select where possible. | 19.2 |
| lu-skeleton | `ng generate @lucca-front/ng:lu-skeleton` | Migrate HTML skeletons to lu-skeleton-text and lu-skeleton-shape, and write a migration report | — |
| lu-text-input | `ng generate @lucca-front/ng:lu-text-input` | Migrate deprecated textfield into lu-text-input where possible. | 21.0 |
| menu | `ng generate @lucca-front/ng:menu` | Migrate the deprecated .menu classes to .horizontalNavigation. | 22.2 |
| new-icons | `ng generate @lucca-front/ng:new-icons` | Replace old icon names with new ones. | 17.2 |
| no-value | `ng generate @lucca-front/ng:no-value` | Replace the dashes of empty Lucca Front table cells with the lu-no-value component | 22.2 |
| palettes | `ng generate @lucca-front/ng:palettes` | Replace palettes with new names. | 17.4 |
| reorder | `ng generate @lucca-front/ng:reorder` | Make cdkDropList lists accessible with luReorder: keyboard and menu moves, announcements | 22.2 |
| text-size | `ng generate @lucca-front/ng:text-size` | Replace the deprecated .(pr-)u-textXS~XXXL utilities with the body and heading utilities, and write a migration report | 22.2 |
| tokens-radius | `ng generate @lucca-front/ng:tokens-radius` | Replace radius tokens with new names. | 20.2 |
| tokens-typo | `ng generate @lucca-front/ng:tokens-typo` | Replace typography tokens with new names. | 20.1 |

