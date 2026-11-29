import { createContext, useContext } from 'react';
import { buildTheme } from '@unveil/shared/design-system';

export type Theme = ReturnType<typeof buildTheme>;

export const ThemeContext = createContext<Theme | null>(null);

export const useTheme = (): Theme => {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('Theme is not available.');
  return theme;
};
