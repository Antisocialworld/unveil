import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  AVATAR_IDS,
  CATEGORIES,
  COPY,
  formatCopy,
  type AvatarId,
  type CategoryId,
} from '@unveil/shared';
import { AppText } from '../components/AppText';
import { AvatarIcon } from '../components/AvatarIcon';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Layer } from '../components/Layer';
import { TextLink } from '../components/TextLink';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  initialAvatar: AvatarId;
  initialCategories: CategoryId[];
  busy: boolean;
  error: string;
  onSave: (avatarId: AvatarId, categories: CategoryId[]) => void;
  onSkip: () => void;
};

export const SetupLayer = ({ initialAvatar, initialCategories, busy, error, onSave, onSkip }: Props) => {
  const theme = useTheme();
  const [avatarId, setAvatarId] = useState<AvatarId>(initialAvatar);
  const [categories, setCategories] = useState<CategoryId[]>(initialCategories);

  const toggleCategory = (id: CategoryId) => {
    setCategories((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  };

  return (
    <Layer variant="full" accessibilityLabel={COPY.setupLayer}>
      <ScrollView contentContainerStyle={{ gap: theme.spacing.base }}>
        <AppText role="headlineSmall" accessibilityRole="header">
          {COPY.setupTitle}
        </AppText>
        <AppText role="bodyMedium">{COPY.setupHint}</AppText>
        {error ? <AppText role="bodyMedium">{error}</AppText> : null}

        <AppText role="titleSmall" accessibilityRole="header">
          {COPY.chooseYourIcon}
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          {AVATAR_IDS.map((id) => {
            const selected = avatarId === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={formatCopy(COPY.avatarChoice, { id })}
                accessibilityState={{ selected }}
                onPress={() => setAvatarId(id)}
                style={{
                  minHeight: theme.minTouchTarget,
                  minWidth: theme.minTouchTarget,
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: theme.spacing.xs,
                  borderWidth: theme.borderWidth.medium,
                  borderColor: selected ? theme.semantic.focusRing.color : theme.semantic.inputBorder,
                  borderRadius: theme.radius.medium,
                }}
              >
                <AvatarIcon id={id} size="lg" />
              </Pressable>
            );
          })}
        </View>

        <AppText role="titleSmall" accessibilityRole="header">
          {COPY.whatDoYouCheck}
        </AppText>
        <View style={{ gap: theme.spacing.xs }}>
          {CATEGORIES.map((entry) => {
            const selected = categories.includes(entry.id);
            return (
              <Pressable
                key={entry.id}
                accessibilityRole="button"
                accessibilityLabel={entry.label}
                accessibilityState={{ selected }}
                onPress={() => toggleCategory(entry.id)}
                style={{
                  minHeight: theme.minTouchTarget,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: theme.spacing.sm,
                  paddingHorizontal: theme.spacing.base,
                  borderWidth: theme.borderWidth.hairline,
                  borderColor: selected ? theme.semantic.focusRing.color : theme.semantic.inputBorder,
                  borderRadius: theme.radius.small,
                }}
              >
                {selected ? (
                  <View style={{ flexShrink: 0 }}>
                    <Icon name="check" size="sm" />
                  </View>
                ) : null}
                <View style={{ flex: 1, flexShrink: 1 }}>
                  <AppText role="bodyLarge" style={{ color: theme.colors.onSurface }}>
                    {entry.label}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Button
          label={COPY.finish}
          onPress={() => onSave(avatarId, categories)}
          loading={busy}
          disabled={categories.length === 0}
        />
        {categories.length === 0 ? <AppText role="bodySmall">{COPY.setupFinishHint}</AppText> : null}
        <TextLink label={COPY.skip} accessibilityHint={COPY.setupSkipHint} onPress={onSkip} />
      </ScrollView>
    </Layer>
  );
};
