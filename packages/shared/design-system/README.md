# Unveil design system (Expo / React Native)

Locked by the owner: primary tone 40 = #C2DAB8. No colour value in `colors/` was changed. The five original colour files are byte-identical to what the owner supplied (the 9 duplicate copies were dropped).

## What the app imports (all TypeScript, one entry: `index.ts`)
- `colors/colors.ts`: light and dark colour roles, palettes, `stateOpacity`. Owner's file, never edited.
- `colors/semantic.ts`: aliases only (no new hex): the four result-label look, filled button, focus ring, forbidden pairs.
- `typography/typography.ts`: 17 styles in px (rem x 16), per-style text-size caps.
- `layout/tokens-extra.ts`: spacing, radius, border widths, touch target, icon sizes, motion, elevation, scrim.
- `theme/theme.ts`: `resolveScheme('system' | 'light' | 'dark', systemScheme)` and `buildTheme(scheme)`.

## Kept for reference (the app does not load these)
`colors/color-tokens.css`, `tokens.json`, `material-theme.json`, `tailwind.colors.js`, `typography/design-variables.non-color.css`, `typography/typography-semantic-roles.json` (web version), `layout/design-tokens.radius.json`, `colors/COLOR-SYSTEM.md`.

## Rules
1. Never hard-code hex, sizes or spacing in a component. Use the theme.
2. Pair roles as designed: X on on-X; surface containers with on-surface. Do not use the pairs in `forbiddenPairs`.
3. Result labels: one neutral look, icon plus text. No error, warning or success colours.
4. Theme default is the phone's setting; the person can override it (later phase; Phase 0 follows the phone's setting).
5. Fonts: Red Hat Display (500, 600) and Inter (500) bundled inside the app and registered with expo-font as `RedHatDisplay-Medium`, `RedHatDisplay-SemiBold`, `Inter-Medium`. Never loaded from another host. Until loaded, use the system font.
   Font files live in `fonts/`. See `fonts/README.md` for which are present.
6. Shadows: colour is always the `shadow` role from `colors/` (never a hex, never a tint). Strength comes from `elevation` in `layout/tokens-extra.ts`.
7. Respect reduce-motion (`motion.reduceMotion`) and the text-size cap per style.
8. Accessibility: see `typography/typography-semantic-roles.mobile.json`. Touch targets at least 48.

## Fixed in this version
Original files: broken JSON from terminal wrapping fixed; CSS and JSON separated; terminal prompt lines removed. Gaps closed: Expo-format tokens (colours, type, layout), result-label colours, mint button edge and focus ring, the dark primary-accent on primary-container fail (rule, no value change), elevation, scrim, motion, borders, icon sizes, touch target, larger spacing, mobile accessibility roles, theme switching, contrast report.

## Still needs the owner
- Font files and licence: present and checked; source checked in F9 from the official Red Hat Font repository.
- Confirm the picks marked ADDED in `tokens-extra.ts`, the text-size caps, and the neutral result-label look.
- Display Large (62px) is limited to a splash or one hero line; body text stays weight 500 as supplied.

## source/
Owner's original non-colour files, shadow colours removed on purpose: `design-tokens.tokens.json` (type styles), `design-tokens.tokenss.json` (spacing and shadows), `design-tokens.radius.json`, `design-variables.non-color.css`, `typography-semantic-roles.json` (web version). Reference only. The phone app uses `typography/`, `layout/` and `theme/`. Shadow colour is not set here. Use `shadow` from `colors/`.

## tokens/
Every token in three plain formats, generated from the files above. Colours are the owner's, unchanged.
- `design-tokens.json`: W3C design tokens (colour, font, spacing, radius, border, size, motion, elevation, opacity).
- `design-variables.css`: all CSS variables. Part 1 colour (owner file, unchanged), part 2 everything else in px.
- `design-variables.json`: flat list of every CSS variable, plus `darkOverrides`.
