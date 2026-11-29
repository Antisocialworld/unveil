// Typography for Expo / React Native. Generated from design-variables.non-color.css (rem x 16 = px).
// Values are unchanged from the source; only the format changed. Do not edit sizes by hand.
// Fonts: bundle the font files inside the app and register them with expo-font under the names below.
// Never load fonts from another host (Google Fonts included). The owner supplies the files and confirms the licence.

export const fontFamilies = {
  primary: { '500': 'RedHatDisplay-Medium', '600': 'RedHatDisplay-SemiBold' },   // Red Hat Display
  secondary: { '500': 'Inter-Medium' },                                          // Inter
} as const;

// Until the fonts finish loading, render with the system font; never block the first screen on them.
export const fallbackFontFamily = 'System';

// maxFontSizeMultiplier = cap for the phone's text-size setting. Caps are the designer's picks, not from the source tokens.
export const typography = {
  displayLarge: { fontSize: 62, lineHeight: 93, letterSpacing: -2.48, fontFamily: fontFamilies.primary['600'], fontWeight: '600', maxFontSizeMultiplier: 1.0 },
  displayMedium: { fontSize: 48, lineHeight: 72, letterSpacing: -1.056, fontFamily: fontFamilies.primary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.0 },
  displaySmall: { fontSize: 40, lineHeight: 60, letterSpacing: -0.88, fontFamily: fontFamilies.primary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.0 },
  headlineLarge: { fontSize: 32, lineHeight: 48, letterSpacing: -0.499, fontFamily: fontFamilies.primary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.2 },
  headlineMedium: { fontSize: 28, lineHeight: 42, letterSpacing: -0.364, fontFamily: fontFamilies.primary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.2 },
  headlineSmall: { fontSize: 24, lineHeight: 36, letterSpacing: -0.24, fontFamily: fontFamilies.primary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.2 },
  titleLarge: { fontSize: 22, lineHeight: 33, letterSpacing: -0.22, fontFamily: fontFamilies.primary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.3 },
  titleMedium: { fontSize: 16, lineHeight: 24, letterSpacing: -0.136, fontFamily: fontFamilies.primary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.3 },
  titleLargeReduced: { fontSize: 20, lineHeight: 30, letterSpacing: -0.2, fontFamily: fontFamilies.primary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.3 },
  titleMediumIncreased: { fontSize: 18, lineHeight: 27, letterSpacing: -0.18, fontFamily: fontFamilies.primary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.3 },
  titleSmall: { fontSize: 14, lineHeight: 21, letterSpacing: -0.105, fontFamily: fontFamilies.primary['600'], fontWeight: '600', maxFontSizeMultiplier: 1.3 },
  bodyLarge: { fontSize: 16, lineHeight: 24, letterSpacing: -0.128, fontFamily: fontFamilies.secondary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.6 },
  bodyMedium: { fontSize: 14, lineHeight: 21, letterSpacing: -0.098, fontFamily: fontFamilies.secondary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.6 },
  bodySmall: { fontSize: 12, lineHeight: 18, letterSpacing: -0.084, fontFamily: fontFamilies.secondary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.6 },
  labelLarge: { fontSize: 14, lineHeight: 21, letterSpacing: -0.126, fontFamily: fontFamilies.secondary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.4 },
  labelMedium: { fontSize: 12, lineHeight: 18, letterSpacing: -0.108, fontFamily: fontFamilies.secondary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.4 },
  labelSmall: { fontSize: 11, lineHeight: 16.5, letterSpacing: -0.088, fontFamily: fontFamilies.secondary['500'], fontWeight: '500', maxFontSizeMultiplier: 1.4 },
} as const;

export type TypographyRole = keyof typeof typography;
