import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { APP_NAME, COPY, formatCopy } from '@unveil/shared';
import { api } from '../api/client';
import { AppText } from '../components/AppText';
import { Layer } from '../components/Layer';
import { TextLink } from '../components/TextLink';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  onClose: () => void;
};

export const PrivacyNoticePanel = ({ onClose }: Props) => {
  const theme = useTheme();
  const [supportEmail, setSupportEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const result = await api.getSupportContact();
        if (active) setSupportEmail(result.supportEmail);
      } catch {
        if (active) setSupportEmail(null);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Layer variant="sheet" accessibilityLabel={COPY.privacyNoticeTitle} onClose={onClose}>
      <ScrollView contentContainerStyle={{ gap: theme.spacing.base }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
          <View style={{ flex: 1, flexShrink: 1 }}>
            <AppText role="headlineSmall" accessibilityRole="header">
              {COPY.privacyNoticeTitle}
            </AppText>
          </View>
          <View style={{ flexShrink: 0 }}>
            <TextLink label={COPY.close} onPress={onClose} />
          </View>
        </View>
        {supportEmail ? (
          <AppText role="bodyMedium">
            {formatCopy(COPY.privacyController, { appName: APP_NAME, email: supportEmail })}
          </AppText>
        ) : null}
        <AppText role="bodyMedium">{COPY.privacyPurpose}</AppText>
        <AppText role="bodyMedium">{COPY.privacyRecipients}</AppText>
        <AppText role="bodyMedium">{COPY.privacyStorage}</AppText>
        <AppText role="bodyMedium">{COPY.privacyHistoryRetention}</AppText>
        <AppText role="bodyMedium">{COPY.privacyDataRights}</AppText>
        <AppText role="bodyMedium">{COPY.privacyDeleteAccount}</AppText>
        <AppText role="bodyMedium">{COPY.privacyNdpcComplaint}</AppText>
      </ScrollView>
    </Layer>
  );
};
