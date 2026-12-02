import { Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { AppText } from './AppText';

type Props = {
  label: string;
  onPress: () => void;
  accessibilityHint?: string;
  accessibilityRole?: 'link' | 'button';
};

export const TextLink = ({ label, onPress, accessibilityHint, accessibilityRole = 'button' }: Props) => {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={{ minHeight: theme.minTouchTarget, justifyContent: 'center' }}
    >
      <AppText role="labelLarge" style={{ color: theme.semantic.accentOnSurface }}>
        {label}
      </AppText>
    </Pressable>
  );
};
