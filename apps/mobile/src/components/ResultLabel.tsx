import { View } from 'react-native';
import { RESULT_LABELS } from '@unveil/shared';
import { useTheme } from '../theme/ThemeContext';
import type { CheckLabel } from '../check/types';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type Props = {
  label: CheckLabel;
};

const icons: Record<CheckLabel, IconName> = {
  [RESULT_LABELS.found]: 'record-found',
  [RESULT_LABELS.none]: 'record-none',
  [RESULT_LABELS.differs]: 'record-differs',
  [RESULT_LABELS.unchecked]: 'record-unchecked',
};

export const ResultLabel = ({ label }: Props) => {
  const theme = useTheme();
  const look = theme.semantic.recordLabel;

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{
        flexShrink: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
        borderRadius: theme.radius.small,
        borderWidth: look.borderWidth,
        borderColor: look.border,
        backgroundColor: look.container,
      }}
    >
      <View style={{ flexShrink: 0 }}>
        <Icon name={icons[label]} size="sm" />
      </View>
      <View style={{ flex: 1, flexShrink: 1 }}>
        <AppText role="labelLarge" style={{ color: look.onContainer }}>
          {label}
        </AppText>
      </View>
    </View>
  );
};
