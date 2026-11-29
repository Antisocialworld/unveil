import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COPY } from '@unveil/shared';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  variant: 'full' | 'sheet';
  accessibilityLabel: string;
  onClose?: () => void;
  children: ReactNode;
};

export const Layer = ({ variant, accessibilityLabel, onClose, children }: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const sheet = variant === 'sheet';

  return (
    <View style={StyleSheet.absoluteFill}>
      {sheet && onClose ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={COPY.close}
          onPress={onClose}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.semantic.scrim, opacity: theme.scrimOpacity },
          ]}
        />
      ) : null}
      <View
        accessibilityLabel={accessibilityLabel}
        importantForAccessibility="yes"
        accessibilityViewIsModal
        style={[
          sheet
            ? {
                marginTop: 'auto',
                paddingHorizontal: theme.screenMargin.default,
                paddingTop: theme.spacing.base,
                paddingBottom: insets.bottom + theme.spacing.base,
                borderTopLeftRadius: theme.radius.extraLarge,
                borderTopRightRadius: theme.radius.extraLarge,
                backgroundColor: theme.colors.surfaceContainerLow,
                ...theme.elevation.level3,
                shadowColor: theme.colors.shadow,
              }
            : {
                flex: 1,
                paddingTop: insets.top,
                paddingBottom: insets.bottom,
                paddingHorizontal: theme.screenMargin.default,
                backgroundColor: theme.colors.surface,
              },
        ]}
      >
        {children}
      </View>
    </View>
  );
};
