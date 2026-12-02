import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, View } from 'react-native';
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
import { TextField } from '../components/TextField';
import { TextLink } from '../components/TextLink';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  email: string;
  me: MeResponse;
  busy: boolean;
  historySaving?: boolean;
  error: string;
  onClose: () => void;
  onAvatar: (id: AvatarId) => void;
  onLogout: () => void;
  onDeleteAccount: (password: string) => Promise<boolean>;
  onOpenPrivacy?: () => void;
  onCopyMyData?: () => Promise<boolean>;
  onToggleSaveHistory?: (value: boolean) => Promise<void>;
};

export const ProfileLayer = ({
  email,
  me,
  busy,
  historySaving = false,
  error,
  onClose,
  onAvatar,
  onLogout,
  onDeleteAccount,
  onOpenPrivacy,
  onCopyMyData,
  onToggleSaveHistory,
}: Props) => {
  const theme = useTheme();
  const [avatarId, setAvatarId] = useState<AvatarId | null>(me.avatarId);
  const [showGrid, setShowGrid] = useState(avatarId === null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [copyNotice, setCopyNotice] = useState('');
  const marketId: MarketId = me.market ?? 'NG';
  const market = MARKETS.find((entry) => entry.id === marketId)?.label ?? COPY.notAvailable;

  const pickAvatar = (id: AvatarId) => {
    setAvatarId(id);
    setShowGrid(false);
    onAvatar(id);
  };

  return (
    <Layer variant="sheet" accessibilityLabel={COPY.profileLayer} onClose={onClose}>
      <ScrollView contentContainerStyle={{ gap: theme.spacing.base }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
          <View style={{ flex: 1, flexShrink: 1 }}>
            <AppText role="headlineSmall" accessibilityRole="header">
              {COPY.profileTitle}
            </AppText>
          </View>
          <View style={{ flexShrink: 0 }}>
            <TextLink label={COPY.close} onPress={onClose} />
          </View>
        </View>

        {showGrid ? (
          <View style={{ gap: theme.spacing.sm }}>
            <AppText role="titleSmall" accessibilityRole="header">
              {COPY.chooseYourIcon}
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
              {AVATAR_IDS.map((id) => (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={formatCopy(COPY.avatarChoice, { id })}
                  accessibilityState={{ selected: avatarId === id, busy }}
                  disabled={busy}
                  onPress={() => pickAvatar(id)}
                  style={{
                    minHeight: theme.minTouchTarget,
                    minWidth: theme.minTouchTarget,
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: theme.spacing.xs,
                    borderWidth: theme.borderWidth.medium,
                    borderColor: avatarId === id ? theme.semantic.focusRing.color : theme.semantic.inputBorder,
                    borderRadius: theme.radius.medium,
                  }}
                >
                  <AvatarIcon id={id} size="lg" />
                </Pressable>
              ))}
            </View>
          </View>
        ) : avatarId ? (
          <View style={{ gap: theme.spacing.sm }}>
            <View accessible accessibilityLabel={formatCopy(COPY.avatarChoice, { id: avatarId })}>
              <AvatarIcon id={avatarId} size="xl" />
            </View>
            <TextLink label={COPY.changeIcon} onPress={() => setShowGrid(true)} />
          </View>
        ) : null}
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

        {onToggleSaveHistory ? (
          <View style={{ gap: theme.spacing.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm, minHeight: theme.minTouchTarget }}>
              <View style={{ flex: 1, flexShrink: 1 }}>
                <AppText role="bodyLarge" style={{ color: theme.colors.onSurface }}>
                  {COPY.saveHistoryLabel}
                </AppText>
              </View>
              <Switch
                accessibilityLabel={COPY.saveHistoryLabel}
                value={me.saveHistory}
                disabled={busy || historySaving}
                onValueChange={(value) => {
                  void onToggleSaveHistory(value);
                }}
                trackColor={{ false: theme.semantic.inputBorder, true: theme.colors.primary }}
                thumbColor={theme.colors.surfaceContainerLowest}
              />
              {historySaving ? <ActivityIndicator size="small" color={theme.semantic.accentOnSurface} /> : null}
            </View>
            <AppText role="bodySmall">{COPY.saveHistoryHelper}</AppText>
          </View>
        ) : null}

        <View style={{ gap: theme.spacing.sm }}>
          {onCopyMyData ? (
            <View style={{ gap: theme.spacing.xs }}>
              <TextLink
                label={COPY.copyMyData}
                onPress={() => {
                  setCopyNotice('');
                  void (async () => {
                    const copied = await onCopyMyData();
                    setCopyNotice(copied ? COPY.copyMyDataDone : COPY.copyMyDataFailed);
                  })();
                }}
              />
              {copyNotice ? <AppText role="bodySmall">{copyNotice}</AppText> : null}
            </View>
          ) : null}

          {onOpenPrivacy ? <TextLink label={COPY.privacyNoticeTitle} accessibilityRole="link" onPress={onOpenPrivacy} /> : null}

          <TextLink
            label={COPY.deleteAccount}
            onPress={() => {
              setDeletePassword('');
              setConfirmDelete((current) => !current);
            }}
          />
          {confirmDelete ? (
            <View style={{ gap: theme.spacing.sm }}>
              <AppText role="bodySmall">{COPY.deleteAccountBody}</AppText>
              <TextField
                label={COPY.password}
                value={deletePassword}
                onChangeText={setDeletePassword}
                secureTextEntry
                autoCapitalize="none"
              />
              <Button
                label={COPY.deleteAccountConfirm}
                disabled={busy || deletePassword.trim() === ''}
                onPress={() => {
                  void onDeleteAccount(deletePassword);
                }}
              />
              <TextLink label={COPY.cancel} onPress={() => setConfirmDelete(false)} />
            </View>
          ) : null}
        </View>

        <Button label={COPY.logOut} onPress={onLogout} />
      </ScrollView>
    </Layer>
  );
};
