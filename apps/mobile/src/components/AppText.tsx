import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';
import { fallbackFontFamily, typography, type TypographyRole } from '@unveil/shared/design-system';
import { accessibilityRoleFor } from '../theme/a11yRoles';
import { useFontsReady } from '../theme/FontsContext';
import { useTheme } from '../theme/ThemeContext';

type Props = Omit<TextProps, 'role'> & {
  role: TypographyRole;
  children: ReactNode;
};

export const AppText = ({ role, children, style, accessibilityRole, maxFontSizeMultiplier, ...rest }: Props) => {
  const theme = useTheme();
  const fontsReady = useFontsReady();
  const roleStyle = typography[role];

  return (
    <Text
      {...rest}
      accessibilityRole={accessibilityRole ?? accessibilityRoleFor(role)}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? roleStyle.maxFontSizeMultiplier}
      style={[
        { ...roleStyle, fontFamily: fontsReady ? roleStyle.fontFamily : fallbackFontFamily },
        { color: theme.colors.onSurface },
        style,
      ]}
    >
      {children}
    </Text>
  );
};
