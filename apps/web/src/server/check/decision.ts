import { COPY, RESULT_LABELS, formatCopy, quoteFromRegulator, type CheckReasonCode } from '@unveil/shared';
import { compareFields } from './compare';
import { allowedSourceUrl } from './registry';
import type { AdapterReply, CheckInput, RecordFields, SourceCard, CheckSource } from './types';

type CardSource = Pick<CheckSource, 'id' | 'name' | 'linkOutUrl' | 'linkAllowlist' | 'homeCountry' | 'community' | 'attribution'>;

const reasonText = (code: CheckReasonCode): string => {
  switch (code) {
    case 'NOT_IDENTIFIED':
      return COPY.checkReasonNotIdentified;
    case 'OUT_OF_SCOPE':
      return COPY.checkReasonOutOfScope;
    case 'LINK_ONLY':
      return COPY.checkReasonLinkOnly;
    case 'SOURCE_DOWN':
      return COPY.checkReasonSourceDown;
    case 'OFFLINE':
      return COPY.checkReasonOffline;
    case 'DETAILS_MISSING':
      return COPY.checkReasonDetailsMissing;
    case 'MANY_MATCHES':
      return COPY.checkReasonManyMatches;
    default:
      return COPY.couldNotCheckHint;
  }
};

const sourceBase = (source: CardSource, checkedOn: string, market?: string, asOf?: string) => {
  const sourceUrl = allowedSourceUrl(source);
  return {
    sourceId: source.id,
    sourceName: source.name,
    checkedOn,
    ...(asOf ? { asOf } : {}),
    ...(market && source.homeCountry !== market ? { country: source.homeCountry } : {}),
    ...(sourceUrl ? { sourceUrl } : {}),
    ...(source.community ? { isCommunity: true } : {}),
    ...(source.attribution ? { attribution: source.attribution } : {}),
  };
};

const recordFields = (record?: RecordFields): Partial<SourceCard> => ({
  ...(record?.productName ? { productName: record.productName } : {}),
  ...(record?.number ? { number: record.number } : {}),
  ...(record?.barcode ? { barcode: record.barcode } : {}),
  ...(record?.holder ? { holder: record.holder } : {}),
  ...(record?.form ? { form: record.form } : {}),
  ...(record?.expiry ? { expiry: record.expiry } : {}),
  ...(record?.recordStatus ? { recordStatus: record.recordStatus } : {}),
});

const hasInputDetails = (input: CheckInput): boolean =>
  Boolean(input.name?.trim() && input.maker?.trim() && input.form?.trim());

const hasRecordDetails = (record: RecordFields): boolean =>
  Boolean(record.productName?.trim() && record.holder?.trim() && record.form?.trim());

// Only an explicit active status counts. Anything else, including a missing status, fails closed.
export const isActiveStatus = (status?: string): boolean => status?.trim().toLowerCase() === 'active';

const parseExpiryUtc = (expiry?: string): number | undefined => {
  if (!expiry) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(expiry.trim());
  if (!match) return undefined;
  const date = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date) ? undefined : date;
};

export const expiryEarlierThanToday = (expiry: string | undefined, now: Date): boolean => {
  const date = parseExpiryUtc(expiry);
  if (date === undefined) return false;
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return date < today;
};

const selectPreferredRow = (rows: RecordFields[], now: Date): { row: RecordFields; activeAndUnexpired: boolean } => {
  const activeUnexpired = rows.filter(
    (row) => isActiveStatus(row.recordStatus) && !row.datesUnknown && Boolean(row.expiry) && !expiryEarlierThanToday(row.expiry, now),
  );
  if (activeUnexpired.length > 0) {
    const sorted = [...activeUnexpired].sort((a, b) => (parseExpiryUtc(b.expiry) ?? -Infinity) - (parseExpiryUtc(a.expiry) ?? -Infinity));
    return { row: sorted[0]!, activeAndUnexpired: true };
  }
  const sorted = [...rows].sort((a, b) => (parseExpiryUtc(b.expiry) ?? -Infinity) - (parseExpiryUtc(a.expiry) ?? -Infinity));
  return { row: sorted[0]!, activeAndUnexpired: false };
};

const quotedStatusReason = (source: CheckSource, status: string): string =>
  formatCopy(COPY.checkReasonQuotedStatus, { quoted: quoteFromRegulator(source.name, status) });

const canSayNoRecord = (source: CheckSource, input: CheckInput): boolean =>
  source.sourceKind === 'REGULATOR' &&
  source.coverage === 'FULL' &&
  source.status === 'ACTIVE' &&
  source.covers.includes(input.category) &&
  source.homeCountry === input.market;

export const uncheckedCard = (
  source: CardSource,
  checkedOn: string,
  code: CheckReasonCode,
  asOf?: string,
  market?: string,
): SourceCard => ({
  ...sourceBase(source, checkedOn, market, asOf),
  label: RESULT_LABELS.unchecked,
  reasonCode: code,
  reason: reasonText(code),
});

export const decideCard = (source: CheckSource, input: CheckInput, reply: AdapterReply, checkedOn: string): SourceCard => {
  const base = sourceBase(source, checkedOn, input.market, reply.asOf);

  if (reply.kind === 'not_identified') {
    return { ...base, label: RESULT_LABELS.unchecked, reasonCode: 'NOT_IDENTIFIED', reason: reasonText('NOT_IDENTIFIED') };
  }
  if (reply.kind === 'many_matches') {
    return { ...base, label: RESULT_LABELS.unchecked, reasonCode: 'MANY_MATCHES', reason: reasonText('MANY_MATCHES') };
  }

  // Community sources never produce labels 1 to 3.
  if (source.sourceKind === 'COMMUNITY') {
    if (reply.kind === 'match') {
      return {
        ...base,
        ...recordFields(reply.record),
        label: RESULT_LABELS.unchecked,
        reason: formatCopy(COPY.checkCommunityListed, { source: source.name }),
      };
    }
    return { ...base, label: RESULT_LABELS.unchecked, reason: COPY.couldNotCheckHint };
  }

  if (reply.kind === 'quoted_status') {
    return {
      ...base,
      ...recordFields(reply.record),
      label: RESULT_LABELS.unchecked,
      reason: quotedStatusReason(source, reply.status),
    };
  }

  if (reply.kind === 'no_match') {
    if (canSayNoRecord(source, input)) {
      return { ...base, label: RESULT_LABELS.none };
    }
    return { ...base, label: RESULT_LABELS.unchecked, reasonCode: 'OUT_OF_SCOPE', reason: COPY.checkPartialNoMatch };
  }

  let record: RecordFields;
  let differingFromReply: string[] | undefined;

  if (reply.kind === 'many_rows') {
    const selected = selectPreferredRow(reply.rows, new Date(checkedOn));
    if (!selected.activeAndUnexpired) {
      const quoted = selected.row.recordStatus?.trim();
      return {
        ...base,
        ...recordFields(selected.row),
        label: RESULT_LABELS.unchecked,
        reason: quoted ? quotedStatusReason(source, quoted) : COPY.couldNotCheckHint,
      };
    }
    record = selected.row;
  } else {
    record = reply.record;
    differingFromReply = reply.differingFields;
  }

  if (record.datesUnknown || !isActiveStatus(record.recordStatus)) {
    const quoted = record.recordStatus?.trim();
    return {
      ...base,
      ...recordFields(record),
      label: RESULT_LABELS.unchecked,
      reason: quoted ? quotedStatusReason(source, quoted) : COPY.couldNotCheckHint,
    };
  }

  if (expiryEarlierThanToday(record.expiry, new Date(checkedOn))) {
    return {
      ...base,
      ...recordFields(record),
      label: RESULT_LABELS.unchecked,
      reason: COPY.couldNotCheckHint,
    };
  }

  if (!hasInputDetails(input) || !hasRecordDetails(record)) {
    return {
      ...base,
      ...recordFields(record),
      label: RESULT_LABELS.unchecked,
      reasonCode: 'DETAILS_MISSING',
      reason: reasonText('DETAILS_MISSING'),
    };
  }

  const differing = [
    ...new Set([
      ...(differingFromReply ?? []),
      ...compareFields(
        { name: input.name, maker: input.maker, form: input.form },
        { productName: record.productName, holder: record.holder, manufacturer: record.manufacturer, form: record.form },
      ),
    ]),
  ];

  if (differing.length > 0) {
    return {
      ...base,
      ...recordFields(record),
      label: RESULT_LABELS.differs,
      differingFields: differing,
    };
  }

  return {
    ...base,
    ...recordFields(record),
    label: RESULT_LABELS.found,
  };
};
