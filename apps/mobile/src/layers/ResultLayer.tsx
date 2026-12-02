import * as Clipboard from 'expo-clipboard';
import { Linking, ScrollView, View } from 'react-native';
import {
  COPY,
  NAFDAC_LINK_ALLOWLIST,
  NAFDAC_REPORT,
  NAFDAC_SIDE_EFFECT_URL,
  REPORT_ROW_ENABLED,
  RESULT_LABELS,
  formatCopy,
  formatDayMonthYear,
  nafdacToolUrl,
} from '@unveil/shared';
import type { CheckRecord } from '../check/types';
import { AppText } from '../components/AppText';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Layer } from '../components/Layer';
import { ResultLabel } from '../components/ResultLabel';
import { TextLink } from '../components/TextLink';
import { useTheme } from '../theme/ThemeContext';

type Props = {
  records: CheckRecord[];
  typedNumber?: string;
  onClose: () => void;
};

export const ResultLayer = ({ records, typedNumber, onClose }: Props) => {
  const theme = useTheme();
  const category = records[0]?.category;
  const labels = records.map((record) => record.label);
  const isDrug = category === 'drugs';
  const isPesticide = category === 'pesticides';
  const hasUnchecked = labels.some((label) => label === RESULT_LABELS.unchecked);
  const hasZeroRows = records.some(
    (record) => record.label === RESULT_LABELS.none || (record.label === RESULT_LABELS.unchecked && record.reason === COPY.checkPartialNoMatch),
  );
  const toolUrl = nafdacToolUrl(category);
  const showToolLink = Boolean(toolUrl) && labels.some((label) => label === RESULT_LABELS.unchecked || label === RESULT_LABELS.none);
  const showReportRow = REPORT_ROW_ENABLED && labels.some((label) => label === RESULT_LABELS.none || label === RESULT_LABELS.differs);
  const copyNumber = typedNumber?.trim() || records.find((record) => record.number?.trim())?.number?.trim();
  const sideEffectAllowed = NAFDAC_LINK_ALLOWLIST.includes(NAFDAC_SIDE_EFFECT_URL);

  const openNafdacTool = () => {
    if (!toolUrl) return;
    void (async () => {
      if (copyNumber) await Clipboard.setStringAsync(copyNumber);
      await Linking.openURL(toolUrl);
    })();
  };

  const openSideEffect = () => {
    if (!sideEffectAllowed) return;
    void Linking.openURL(NAFDAC_SIDE_EFFECT_URL);
  };

  return (
    <Layer variant="sheet" accessibilityLabel={COPY.resultLayer} onClose={onClose}>
      <ScrollView contentContainerStyle={{ gap: theme.spacing.base }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
          <View style={{ flex: 1, flexShrink: 1 }}><AppText role="titleSmall" accessibilityRole="header">{COPY.recordDetails}</AppText></View>
          <View style={{ flexShrink: 0 }}><TextLink label={COPY.close} onPress={onClose} /></View>
        </View>
        {records.map((record, index) => {
          const differing = record.differingFields ?? [];
          const canOpenRecord = !!record.sourceUrl && record.sourceUrl.startsWith('https://');
          const fields: { key: string; label: string; value: string }[] = [];
          const addField = (key: string, label: string, value?: string) => { const trimmed = value?.trim(); if (trimmed) fields.push({ key, label, value: trimmed }); };
          addField('number', COPY.number, record.number);
          addField('barcode', COPY.productCode, record.barcode);
          addField('batch', COPY.batch, record.batch);
          addField('product', COPY.product, record.productName);
          addField('holder', COPY.holder, record.holder);
          addField('form', COPY.form, record.form);
          addField('expiry', COPY.expiry, record.expiry);
          const asOfText = record.asOf ? formatCopy(COPY.checkAsOf, { date: formatDayMonthYear(record.asOf) }) : formatCopy(COPY.checkCheckedOn, { date: formatDayMonthYear(record.checkedOn) });
          return (
            <View key={`${record.sourceId}-${index}`} style={{ gap: theme.spacing.sm, padding: theme.spacing.base, borderWidth: theme.borderWidth.hairline, borderColor: theme.semantic.inputBorder, borderRadius: theme.radius.medium, backgroundColor: theme.colors.surfaceContainerLow }}>
              <ResultLabel label={record.label} />
              {record.label === RESULT_LABELS.none ? (
                <View style={{ gap: theme.spacing.xs }}>
                  <AppText role="bodyMedium">{formatCopy(COPY.checkNoRecordFound, { date: formatDayMonthYear(record.checkedOn) })}</AppText>
                  <AppText role="bodyMedium">{COPY.checkNoRecordReason}</AppText>
                </View>
              ) : null}
              {record.label === RESULT_LABELS.unchecked ? <AppText role="bodyMedium">{record.reason ?? COPY.couldNotCheckHint}</AppText> : null}
              {fields.length > 0 ? (
                <View style={{ gap: theme.spacing.sm }}>
                  {fields.map((field) => (
                    <View key={field.key} style={{ gap: theme.spacing.xs }}>
                      <AppText role="labelMedium">{field.label}</AppText>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
                        <View style={{ flex: 1, flexShrink: 1 }}><AppText role="bodyLarge" style={{ color: theme.colors.onSurface }}>{field.value}</AppText></View>
                        {differing.includes(field.key) || differing.includes(field.label) ? (
                          <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
                            <View style={{ flexShrink: 0 }}><Icon name="record-differs" size="sm" /></View>
                            <View style={{ flex: 1, flexShrink: 1 }}><AppText role="labelSmall">{COPY.differRow}</AppText></View>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
              ) : <AppText role="bodyMedium">{COPY.resultNoDetails}</AppText>}
              {record.batch?.trim() ? <AppText role="bodySmall">{COPY.batchNote}</AppText> : null}
              <AppText role="bodySmall">{asOfText}</AppText>
              {record.country ? <AppText role="bodySmall">{formatCopy(COPY.checkCountry, { country: record.country })}</AppText> : null}
              {canOpenRecord ? <Button label={COPY.openRecord} onPress={() => void Linking.openURL(record.sourceUrl!)} /> : null}
              {record.isCommunity && record.attribution ? <AppText role="bodySmall">{record.attribution}</AppText> : null}
              <AppText role="bodySmall">{formatCopy(COPY.checkFooter, { date: formatDayMonthYear(record.checkedOn), source: record.sourceName })}</AppText>
            </View>
          );
        })}
        {hasUnchecked || hasZeroRows ? (
          <View style={{ gap: theme.spacing.xs }}>
            {hasUnchecked ? (
              <>
                <AppText role="bodySmall">{COPY.checkTipBarcode}</AppText>
                <AppText role="bodySmall">{COPY.checkTipExactNumber}</AppText>
              </>
            ) : null}
            {hasZeroRows ? <AppText role="bodySmall">{COPY.checkTipPartialSource}</AppText> : null}
          </View>
        ) : null}
        <AppText role="bodySmall">{COPY.checkStandingSentence}</AppText>
        {isDrug ? (
          <View style={{ gap: theme.spacing.xs }}>
            <AppText role="bodySmall">{COPY.checkDrugDisclaimer}</AppText>
            <AppText role="bodySmall">{COPY.checkEmergencyLine}</AppText>
            <AppText role="bodySmall">{COPY.checkDrugScratchLine}</AppText>
          </View>
        ) : null}
        {isPesticide ? <AppText role="bodySmall">{COPY.checkPesticideLine}</AppText> : null}
        {isDrug ? <TextLink label={COPY.reportSideEffect} accessibilityRole="link" onPress={openSideEffect} /> : null}
        {showToolLink ? <Button label={COPY.checkOnNafdac} onPress={openNafdacTool} /> : null}
        {showReportRow ? (
          <View style={{ gap: theme.spacing.xs }}>
            <AppText role="labelMedium">{COPY.reportToNafdac}</AppText>
            <AppText role="bodyMedium">{COPY.reportConcern}</AppText>
            <TextLink
              label={formatCopy(COPY.reportComplaints, { value: NAFDAC_REPORT.complaints.label })}
              accessibilityRole="link"
              onPress={() => void Linking.openURL(`tel:${NAFDAC_REPORT.complaints.tel}`)}
            />
            <TextLink
              label={formatCopy(COPY.reportEnquiries, { value: NAFDAC_REPORT.enquiries.label })}
              accessibilityRole="link"
              onPress={() => void Linking.openURL(`tel:${NAFDAC_REPORT.enquiries.tel}`)}
            />
            <AppText role="bodyMedium">{COPY.reportIndependent}</AppText>
            <TextLink
              label={formatCopy(COPY.reportEmail, { email: NAFDAC_REPORT.email })}
              accessibilityRole="link"
              onPress={() => void Linking.openURL(`mailto:${NAFDAC_REPORT.email}`)}
            />
          </View>
        ) : null}
      </ScrollView>
    </Layer>
  );
};
