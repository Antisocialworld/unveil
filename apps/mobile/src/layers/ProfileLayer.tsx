import { Pressable, ScrollView, View } from 'react-native';
import {
  AVATAR_IDS,
  COPY,
  MARKETS,
  formatCopy,
  type AvatarId,
  type MarketId,
  type MeResponse,
} from '@unveil/shared';
import { AppText } from '../components/AppText';
import { AvatarIcon } from '../components/AvatarIcon';
import { Button } from '../components/Button';
import { Layer } from '../components/Layer';
import { TextLink } from '../components/TextLink';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  email: string;
  me: MeResponse;
  busy: boolean;
  error: string;
  onClose: () => void;
  onAvatar: (id: AvatarId) => void;
  onLogout: () => void;
};

export const ProfileLayer = ({ email, me, busy, error, onClose, onAvatar, onLogout }: Props) => {
  const theme = useTheme();
  const marketId: MarketId = me.market ?? 'NG';
  const market = MARKETS.find((entry) => entry.id === marketId)?.label ?? COPY.notAvailable;

  return (
    <Layer variant="sheet" accessibilityLabel={COPY.profileLayer} onClose={onClose}>
      <ScrollView contentContainerStyle={{ gap: theme.spacing.base }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
          <AppText role="headlineSmall" accessibilityRole="header">
            {COPY.profileTitle}
          </AppText>
          <TextLink label={COPY.close} onPress={onClose} />
        </View>

        <AppText role="titleSmall" accessibilityRole="header">
          {COPY.chooseYourIcon}
        </AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          {AVATAR_IDS.map((id) => {
            const selected = (me.avatarId ?? 'a1') === id;
            return (
              <Pressable
                key={id}
                accessibilityRole="button"
                accessibilityLabel={formatCopy(COPY.avatarChoice, { id })}
                accessibilityState={{ selected, busy }}
                disabled={busy}
                onPress={() => onAvatar(id)}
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
        {error ? <AppText role="bodyMedium">{error}</AppText> : null}

        <View style={{ gap: theme.spacing.xs }}>
          <AppText role="labelMedium">{COPY.email}</AppText>
          <AppText role="bodyLarge" style={{ color: theme.colors.onSurface }}>
            {email}
          </AppText>
        </View>
        <View style={{ gap: theme.spacing.xs }}>
          <AppText role="labelMedium">{COPY.market}</AppText>
          <AppText role="bodyLarge" style={{ color: theme.colors.onSurface }}>
            {market}
          </AppText>
        </View>

        <Button label={COPY.logOut} onPress={onLogout} />
      </ScrollView>
    </Layer>
  );
};
