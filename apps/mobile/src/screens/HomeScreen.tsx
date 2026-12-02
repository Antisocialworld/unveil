import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES, COPY, TAGLINE, type AvatarId, type CategoryId } from '@unveil/shared';
import type { CheckRecord } from '../check/types';
import { AppText } from '../components/AppText';
import { AvatarIcon } from '../components/AvatarIcon';
import { Button } from '../components/Button';
import { ResultLabel } from '../components/ResultLabel';
import { TextLink } from '../components/TextLink';
import { Wordmark } from '../components/Wordmark';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  avatarId: AvatarId;
  selectedCategory: CategoryId;
  recent: CheckRecord[];
  historyError: string;
  historyBusy: boolean;
  onSelectCategory: (id: CategoryId) => void;
  onOpenProfile: () => void;
  onScan: () => void;
  onOpenResult: (record: CheckRecord) => void;
  onClearHistory: () => Promise<boolean>;
};

const recentTime = (value: string): string =>
  new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const recentTitle = (record: CheckRecord): string =>
  record.number?.trim() || record.productName?.trim() || record.barcode?.trim() || COPY.notAvailable;

export const HomeScreen = ({
  avatarId,
  selectedCategory,
  recent,
  historyError,
  historyBusy,
  onSelectCategory,
  onOpenProfile,
  onScan,
  onOpenResult,
  onClearHistory,
}: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.surface }}
      contentContainerStyle={{
        flexGrow: 1,
        gap: theme.spacing.xl,
        paddingTop: insets.top + theme.spacing.base,
        paddingBottom: insets.bottom + theme.spacing.base,
        paddingHorizontal: theme.screenMargin.default,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.base }}>
        <View style={{ flex: 1, flexShrink: 1 }}>
          <Wordmark />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={COPY.openProfile}
          onPress={onOpenProfile}
          style={{
            flexShrink: 0,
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
                <AppText role="labelLarge" style={{ color: selected ? theme.colors.onSecondaryContainer : theme.colors.onSurface }}>
                  {entry.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: theme.spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
          <View style={{ flex: 1, flexShrink: 1 }}>
            <AppText role="titleSmall" accessibilityRole="header">
              {COPY.recentChecks}
            </AppText>
          </View>
          {recent.length > 0 ? (
            <View style={{ flexShrink: 0 }}>
              <TextLink label={COPY.clearHistory} onPress={() => setConfirmClear(true)} />
            </View>
          ) : null}
        </View>
        {historyError ? <AppText role="bodySmall">{historyError}</AppText> : null}
        {recent.length === 0 ? (
          <View style={{ gap: theme.spacing.xs }}>
            <AppText role="bodyMedium">{COPY.noChecks}</AppText>
            <AppText role="bodySmall">{COPY.noChecksHint}</AppText>
          </View>
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            {recent.map((record) => (
              <Pressable
                key={`${record.checkedOn}-${record.sourceId}-${record.number ?? record.barcode ?? ''}`}
                accessibilityRole="button"
                accessibilityLabel={`${recentTitle(record)}. ${record.label}. ${recentTime(record.checkedOn)}`}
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
                  {recentTitle(record)}
                </AppText>
                <ResultLabel label={record.label} />
                <AppText role="bodySmall">{recentTime(record.checkedOn)}</AppText>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <Modal
        visible={confirmClear}
        transparent
        onRequestClose={() => setConfirmClear(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: theme.screenMargin.default }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={COPY.close}
            onPress={() => setConfirmClear(false)}
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: theme.semantic.scrim, opacity: theme.scrimOpacity },
            ]}
          />
          <View
            accessibilityViewIsModal
            style={{
              gap: theme.spacing.base,
              padding: theme.spacing.base,
              borderRadius: theme.radius.large,
              backgroundColor: theme.colors.surfaceContainerLow,
              ...theme.elevation.level3,
              shadowColor: theme.colors.shadow,
            }}
          >
            <AppText role="titleSmall" accessibilityRole="header">
              {COPY.clearHistoryConfirm}
            </AppText>
            <Button
              label={COPY.clear}
              disabled={historyBusy}
              onPress={() => {
                void (async () => {
                  const cleared = await onClearHistory();
                  if (cleared) setConfirmClear(false);
                })();
              }}
            />
            <TextLink label={COPY.cancel} onPress={() => setConfirmClear(false)} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};
