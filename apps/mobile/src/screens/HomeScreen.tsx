import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES, COPY, TAGLINE, type AvatarId, type CategoryId } from '@unveil/shared';
import type { CheckRecord } from '../check/types';
import { AppText } from '../components/AppText';
import { AvatarIcon } from '../components/AvatarIcon';
import { Button } from '../components/Button';
import { ResultLabel } from '../components/ResultLabel';
import { Wordmark } from '../components/Wordmark';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  avatarId: AvatarId;
  selectedCategory: CategoryId;
  recent: CheckRecord[];
  onSelectCategory: (id: CategoryId) => void;
  onOpenProfile: () => void;
  onScan: () => void;
  onOpenResult: (record: CheckRecord) => void;
};

const recentTime = (value: string): string =>
  new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const HomeScreen = ({
  avatarId,
  selectedCategory,
  recent,
  onSelectCategory,
  onOpenProfile,
  onScan,
  onOpenResult,
}: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        gap: theme.spacing.xl,
        paddingTop: insets.top + theme.spacing.base,
        paddingBottom: insets.bottom + theme.spacing.base,
        paddingHorizontal: theme.screenMargin.default,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.base }}>
        <Wordmark />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={COPY.openProfile}
          onPress={onOpenProfile}
          style={{
            minHeight: theme.minTouchTarget,
            minWidth: theme.minTouchTarget,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AvatarIcon id={avatarId} size="lg" />
        </Pressable>
      </View>

      <View
        style={{
          gap: theme.spacing.base,
          padding: theme.spacing.base,
          borderRadius: theme.radius.large,
          backgroundColor: theme.colors.primaryContainer,
        }}
      >
        <AppText role="headlineSmall" accessibilityRole="header" style={{ color: theme.colors.onPrimaryContainer }}>
          {TAGLINE}
        </AppText>
        <Button label={COPY.scan} onPress={onScan} />
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        <AppText role="titleSmall" accessibilityRole="header">
          {COPY.whatDoYouCheck}
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          {CATEGORIES.map((entry) => {
            const selected = selectedCategory === entry.id;
            return (
              <Pressable
                key={entry.id}
                accessibilityRole="button"
                accessibilityLabel={entry.label}
                accessibilityState={{ selected }}
                onPress={() => onSelectCategory(entry.id)}
                style={{
                  minHeight: theme.minTouchTarget,
                  justifyContent: 'center',
                  paddingHorizontal: theme.spacing.base,
                  borderWidth: theme.borderWidth.hairline,
                  borderColor: selected ? theme.semantic.focusRing.color : theme.semantic.inputBorder,
                  borderRadius: theme.radius.full,
                  backgroundColor: selected ? theme.colors.secondaryContainer : theme.colors.surfaceContainerLowest,
                }}
              >
                <AppText role="labelLarge" style={{ color: theme.colors.onSurface }}>
                  {entry.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        <AppText role="titleSmall" accessibilityRole="header">
          {COPY.recentChecks}
        </AppText>
        {recent.length === 0 ? (
          <View style={{ gap: theme.spacing.xs }}>
            <AppText role="bodyMedium">{COPY.noChecks}</AppText>
            <AppText role="bodySmall">{COPY.noChecksHint}</AppText>
          </View>
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            {recent.map((record) => (
              <Pressable
                key={`${record.checkedAt}-${record.number ?? ''}`}
                accessibilityRole="button"
                accessibilityLabel={`${record.productName ?? COPY.notAvailable}. ${record.label}. ${recentTime(record.checkedAt)}`}
                onPress={() => onOpenResult(record)}
                style={{
                  minHeight: theme.minTouchTarget,
                  justifyContent: 'center',
                  gap: theme.spacing.xs,
                  paddingHorizontal: theme.spacing.base,
                  paddingVertical: theme.spacing.sm,
                  borderWidth: theme.borderWidth.hairline,
                  borderColor: theme.semantic.inputBorder,
                  borderRadius: theme.radius.medium,
                  backgroundColor: theme.colors.surfaceContainerLow,
                }}
              >
                <AppText role="bodyLarge" style={{ color: theme.colors.onSurface }}>
                  {record.productName ?? COPY.notAvailable}
                </AppText>
                <ResultLabel label={record.label} />
                <AppText role="bodySmall">{recentTime(record.checkedAt)}</AppText>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
};
