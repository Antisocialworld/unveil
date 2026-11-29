import { Linking, ScrollView, View } from 'react-native';
import { COPY, RESULT_LABELS, formatCopy } from '@unveil/shared';
import type { CheckRecord } from '../check/types';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Layer } from '../components/Layer';
import { ResultLabel } from '../components/ResultLabel';
import { TextLink } from '../components/TextLink';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  record: CheckRecord;
  onClose: () => void;
};

const checkedDate = (value: string): string => new Date(value).toLocaleDateString();

export const ResultLayer = ({ record, onClose }: Props) => {
  const theme = useTheme();
  const differing = record.differingFields ?? [];
  const canOpenRecord = record.sourceUrl.startsWith('https://');
  const fields = [
    { label: COPY.product, value: record.productName },
    { label: COPY.number, value: record.number },
    { label: COPY.holder, value: record.holder },
    { label: COPY.expiry, value: record.expiry },
  ];

  return (
    <Layer variant="sheet" accessibilityLabel={COPY.resultLayer} onClose={onClose}>
      <ScrollView contentContainerStyle={{ gap: theme.spacing.base }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
          <ResultLabel label={record.label} />
          <TextLink label={COPY.close} onPress={onClose} />
        </View>

        {record.label === RESULT_LABELS.none ? <AppText role="bodyMedium">{COPY.noRecordHint}</AppText> : null}
        {record.label === RESULT_LABELS.unchecked ? (
          <AppText role="bodyMedium">{record.reason ?? COPY.couldNotCheckHint}</AppText>
        ) : null}

        <AppText role="titleSmall" accessibilityRole="header">
          {COPY.recordDetails}
        </AppText>
        <View style={{ gap: theme.spacing.sm }}>
          {fields.map((field) => (
            <View key={field.label} style={{ gap: theme.spacing.xs }}>
              <AppText role="labelMedium">{field.label}</AppText>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
                <AppText role="bodyLarge" style={{ color: theme.colors.onSurface }}>
                  {field.value ?? COPY.notAvailable}
                </AppText>
                {differing.includes(field.label) ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
                    <Icon name="record-differs" size="sm" />
                    <AppText role="labelSmall">{COPY.differRow}</AppText>
                  </View>
                ) : null}
              </View>
            </View>
          ))}
        </View>

        <AppText role="bodySmall">
          {formatCopy(COPY.checkedSource, {
            date: checkedDate(record.checkedAt),
            source: record.sourceName,
          })}
        </AppText>
        <Button
          label={COPY.openRecord}
          onPress={() => {
            if (canOpenRecord) void Linking.openURL(record.sourceUrl);
          }}
          disabled={!canOpenRecord}
        />
        <AppText role="bodySmall">{COPY.resultFootnote}</AppText>
      </ScrollView>
    </Layer>
  );
};
