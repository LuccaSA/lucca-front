# Avatar

## 2026-12-02 — Initials on decorative palette backgrounds

Status: accepted

**Context** — An avatar without a picture shows the user’s initials on a color derived from their name. Bold initials from size XS to L are not large text, so they need 4.5:1, and a user keeps the same color at every size. Generated colors with white initials met that ratio on few hues.

**Decision** — The background comes from the decorative palettes, one per user, picked from their name, in shade 200. The initials are neutral 800 on every avatar.

- Neutral 800 on shade 200 meets 4.5:1 in every decorative palette.
- One text color for every avatar, with or without a palette: only the background carries the user’s color.
- One shade per palette: a second one barely set users apart, and mixed two intensities in the same list.
- Names one letter or one accent apart get palettes far apart in color. A hash of the name was not kept: it spreads every name at random, so these close names would share a color as often as any two users.
- The colors are available even when an app does not load every decorative palette.
- In HTML, the palette is picked explicitly: deriving it from the name only exists in the component.
- HTML avatars that set their own background color stay unchanged; this is deprecated.

**Consequences** — The enhanced-contrast mode does not change these colors, which already meet 4.5:1. Two users can share a color: the color is decorative, the name identifies the user.

**Rejected options** — Eight other ways to reach the ratio:

- Shade 100: more discreet, but its pale colors set users apart less well than shade 200.
- Initials in neutral 700: they also meet 4.5:1, but look dull on these backgrounds.
- Initials in shade 800 of the background’s palette: a single text color was preferred.
- Generated colors with a constant perceptual lightness (OKLCH): unlimited colors, but outside Prisme.
- White or dark initials depending on the background: one rule for every avatar was preferred.
- A default below 4.5:1 that only passes in the enhanced-contrast mode: only five decorative palettes have a contrasted variant, and automated tests check the default mode.
- Making these shades available in every app: all of them would pay for it, with or without avatars.
- A text shadow: it fills in small initials, and test tools handle it poorly.

**Revisit if** — The decorative palettes change, in values or in number: the color of every user would change.

**Sources** — WCAG 2.2: [1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). RGAA 4.1: [criterion 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2).
