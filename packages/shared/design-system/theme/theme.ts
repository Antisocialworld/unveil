// Theme resolution for Expo / React Native. The agent wires this to useColorScheme() and stores the choice on the device.
import { lightColors, darkColors, stateOpacity } from '../colors/colors';
import { buildSemantic } from '../colors/semantic';
import { typography } from '../typography/typography';
import { spacing, radius, borderWidth, minTouchTarget, iconSize, motion, elevation, scrimOpacity, screenMargin } from '../layout/tokens-extra';

export type ThemePreference = 'system' | 'light' | 'dark'; // default 'system'
export type SchemeName = 'light' | 'dark';

export const resolveScheme = (pref: ThemePreference, system: SchemeName | null | undefined): SchemeName =>
  pref === 'system' ? (system === 'dark' ? 'dark' : 'light') : pref;

export const buildTheme = (scheme: SchemeName) => {
  const colors = scheme === 'dark' ? darkColors : lightColors;
  return {
    scheme,
    colors,
    semantic: buildSemantic(colors),
    typography, spacing, radius, borderWidth, minTouchTarget, iconSize, motion, elevation, scrimOpacity, screenMargin, stateOpacity,
    statusBarStyle: scheme === 'dark' ? ('light' as const) : ('dark' as const),
  };
};
