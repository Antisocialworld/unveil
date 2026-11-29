// Semantic colour roles for Unveil. NO new hex values: every role below is an alias of a role in colors.ts.
// colors.ts is the owner's file and is never edited. Primary tone 40 (#C2DAB8) is locked.
import type { ColorRole } from './colors';

export type Scheme = Record<ColorRole, string>;

export const buildSemantic = (c: Scheme) => ({
  // The four result labels share ONE neutral look. They are told apart by icon and text, never by colour.
  // Never use error, warning or success roles for labels: red or green would read as a verdict.
  recordLabel: {
    container: c.surfaceContainerLow,
    onContainer: c.onSurface,
    border: c.outline,
    borderWidth: 1,
    icon: { found: 'record-found', none: 'record-none', differs: 'record-differs', unchecked: 'record-unchecked' }, // icon keys; the agent maps them to its icon set
  },
  // Filled buttons: mint fill with on-primary text. Mint is 1.43:1 against the light surface, so add a border.
  filledButton: { container: c.primary, label: c.onPrimary, border: c.primaryAccent, borderWidth: 1.5 },
  // Keyboard and screen-reader focus ring.
  focusRing: { color: c.primaryAccent, width: 3, offset: 2 },
  // Text and icons coloured as the brand on any surface.
  accentOnSurface: c.primaryAccent,
  inputBorder: c.outline,          // 3:1 against surface
  divider: c.outlineVariant,       // decorative only; never the only edge of a control
  scrim: c.scrim,                  // use with scrimOpacity
  snackbar: { container: c.inverseSurface, label: c.inverseOnSurface },
});

// Pairs that FAIL contrast. Never use them for text or icons.
export const forbiddenPairs = [
  { scheme: 'light', fg: 'primary', bg: 'surface', ratio: 1.43, why: 'mint is a fill; use primaryAccent for text' },
  { scheme: 'dark', fg: 'primaryAccent', bg: 'primaryContainer', ratio: 3.95, why: 'use onPrimaryContainer for text on primaryContainer' },
  { scheme: 'both', fg: 'outlineVariant', bg: 'surface', ratio: 'under 3', why: 'decorative dividers only' },
] as const;
