// Non-colour tokens for Expo / React Native. Values from the owner's CSS and radius JSON are unchanged.
// Rows marked ADDED are new (the source had none). Added values are the designer's picks; the owner may change them.

// rem x 16 = px. Source names in comments.
export const spacing = {
  none: 0,        // no-spacing
  xs: 4,          // extra-small-spacing
  sm: 8,          // small-spacing
  md: 12,         // medium-spacing
  base: 16,       // base-spacing
  lg: 20,         // large-spacing
  xl: 24,         // extra-large-spacing
  xxl: 32,        // very-large-spacing
  xxxl: 40,       // ADDED
  huge: 48,       // ADDED
  max: 64,        // ADDED
} as const;

export const radius = { none: 0, small: 8, medium: 12, large: 16, extraLarge: 28, full: 9999 } as const; // matches design-tokens.radius.json

export const screenMargin = { default: spacing.base, wide: spacing.xl } as const;           // ADDED
export const borderWidth = { none: 0, hairline: 1, medium: 1.5, thick: 3 } as const;       // ADDED (thick = focus ring)
export const minTouchTarget = 48;                                                          // ADDED (dp, both platforms)
export const iconSize = { sm: 16, md: 20, lg: 24, xl: 32, xxl: 48 } as const;             // ADDED

// ADDED. Duration in ms. Easing as cubic-bezier control points (Material 3 published curves).
export const motion = {
  duration: { short: 100, medium: 250, long: 400, extraLong: 600 },
  easing: {
    standard: [0.2, 0, 0, 1],
    emphasizedDecelerate: [0.05, 0.7, 0.1, 1],
    emphasizedAccelerate: [0.3, 0, 0.8, 0.15],
  },
  // When the phone's reduce-motion setting is on: no movement, fade only, 0 to 100 ms.
  reduceMotion: { duration: 100, allowMovement: false },
} as const;

// ADDED. Android uses `elevation`; iOS uses the shadow props. Shadow colour is always colors.shadow.
export const elevation = {
  level0: { elevation: 0,  shadowOffsetY: 0,  shadowRadius: 0,  shadowOpacity: 0 },
  level1: { elevation: 1,  shadowOffsetY: 1,  shadowRadius: 2,  shadowOpacity: 0.12 },
  level2: { elevation: 3,  shadowOffsetY: 2,  shadowRadius: 4,  shadowOpacity: 0.14 },
  level3: { elevation: 6,  shadowOffsetY: 4,  shadowRadius: 8,  shadowOpacity: 0.16 },
  level4: { elevation: 8,  shadowOffsetY: 6,  shadowRadius: 10, shadowOpacity: 0.18 },
  level5: { elevation: 12, shadowOffsetY: 8,  shadowRadius: 12, shadowOpacity: 0.2 },
} as const;

export const scrimOpacity = 0.32; // ADDED. Use with colors.scrim.
// State-layer opacities (pressed, focus, disabled) live in colors/colors.ts as `stateOpacity`. Hover is not used on phones.
