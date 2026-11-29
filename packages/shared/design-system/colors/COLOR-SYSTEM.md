# Mint and Pearl color system (Material 3)

Source colors: Pantone Light Green (Mint) #C2DAB8 and Pantone Pearl #E7E7EC.

## Files
- color-tokens.css: palettes, light and dark schemes, state opacities. Dark follows the system, or force it with data-theme="dark" or "light".
- tokens.json: W3C design tokens. Roles alias the palette tokens.
- material-theme.json: Theme Builder style export (core colors, both schemes, palettes).
- colors.ts: typed colors for Expo and React Native.
- tailwind.colors.js: Tailwind color map to the CSS variables.

## Key colors
| Palette | Hue | Chroma | Rule |
|---|---|---|---|
| primary | 143.4 | 20.7 | Mint hue and own chroma; mint forced onto tone 40 |
| secondary | 143.4 | 16 | Mint hue, chroma 16 |
| tertiary | 203.4 | 24 | Mint hue +60°, chroma 24 |
| neutral | 257.1 | 6 | Pearl hue, chroma 6 |
| neutral-variant | 257.1 | 8 | Pearl hue, chroma 8 |
| error | 25 | 84 | Google fixed error: hue 25, chroma 84 |
| warning | 78.9 | 60.0 | Custom amber: hue and chroma of #FFB300 |
| success | 155 | 56 | Custom emerald hue 155, chroma 56 |

## Non-standard decisions
- Primary slot 40 is exactly #C2DAB8. Slots 0 to 30 shade toward black and 50 to 100 tint toward white, so primary tone numbers are slot labels, not Material's standard lightness. Real lightness per slot: 0=0.0, 10=21.1, 20=42.3, 30=63.4, 40=84.5, 50=87.1, 60=89.7, 70=92.3, 80=94.8, 90=97.4, 95=98.7, 98=99.5, 99=99.7, 100=100.0.
- On-primary is #243820 (8.43:1 on mint).
- Mint is a light fill. Use `primary-accent` (not `primary`) for text and icons on surfaces: light #546A4E, dark #C2DAB8.
- Neutral and neutral variant use the Pearl hue. Warning and success are custom palettes. Secondary and tertiary use Google's standard tones.
- Material Theme Builder was not used. Hex values come from a self-built HCT solver checked against Google's published palettes (within 1 per channel).

## Rules
1. Never hardcode hex in components. Use role variables (--md-sys-color-*) or the typed colors.
2. Pair roles as designed: X on on-X, X-container on on-X-container, surface containers with on-surface.
3. Surfaces step lowest, low, container, high, highest. Use inverse-surface for snackbars and tooltips.
4. Outlines use outline (3:1) and outline-variant (decorative dividers only).
5. Hover 8%, focus 10%, pressed 10%, dragged 16% state layers, disabled content 38% and container 12%.

## Contrast
106 pairs checked across both schemes (4.5:1 text, 3:1 outlines). 105 pass. Fail: light primary on surface (1.43:1). This is expected: mint is a light fill, so use primary-accent for text.

## Added rules (28 Nov 2026). No colour value above was changed.
6. Primary tone 40 (#C2DAB8) is locked. Never change it, regenerate the palette, or remap slots.
7. Dark mode: never put text or icons in primary-accent on primary-container (3.95:1). Use on-primary-container.
8. Filled buttons on the light surface get a 1.5 border in primary-accent, because mint is 1.43:1 against that surface. Focus ring: primary-accent, 3 wide.
9. The four result labels use one neutral look (surface-container-low, on-surface, outline border) and differ by icon and text. Never use error, warning or success colours for them: red or green would read as a verdict. See `semantic.ts`.
10. Mobile uses `colors.ts` only. The CSS, tokens.json, material-theme.json and tailwind files are kept as the source and web formats; the app does not load them.
11. Full pair list and ratios: `docs/CONTRAST-REPORT.md`.
