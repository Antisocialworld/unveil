import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { AppText } from './AppText';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

export const Button = ({ label, onPress, disabled = false, loading = false, accessibilityHint, style }: Props) => {
  const theme = useTheme();
  const fill = theme.semantic.filledButton;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: theme.minTouchTarget,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.base,
          borderRadius: theme.radius.medium,
          borderWidth: fill.borderWidth,
          borderColor: fill.border,
          backgroundColor: fill.container,
          opacity: disabled ? theme.stateOpacity.disabledContent : pressed ? 1 - theme.stateOpacity.pressed : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fill.label} />
      ) : (
        <AppText role="labelLarge" style={{ color: fill.label }}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
};
