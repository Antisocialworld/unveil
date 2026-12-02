import { RETENTION_HISTORY_DAYS, type CategoryId, type HistoryItem } from '@unveil/shared';
import { retentionDaysCutoff } from './http';

export const HISTORY_MAX_ITEMS = 50;

export const historyWhereForUser = (userId: string, now = new Date()) => ({
  userId,
  checkedAt: { gte: retentionDaysCutoff(now, RETENTION_HISTORY_DAYS) },
});

const trimOrNull = (value: string | null): string | null => {
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

export const toHistoryItem = (record: {
  id: string;
  category: string;
  number: string | null;
  barcode: string | null;
  productName: string | null;
  label: string;
  sourceName: string | null;
  sourceId: string | null;
  asOf: Date | null;
  checkedAt: Date;
}): HistoryItem => {
  const number = trimOrNull(record.number);
  const barcode = trimOrNull(record.barcode);
  const productName = trimOrNull(record.productName);
  const sourceName = trimOrNull(record.sourceName);
  const sourceId = trimOrNull(record.sourceId);

  return {
    id: record.id,
    category: record.category as CategoryId,
    ...(number ? { number } : {}),
    ...(barcode ? { barcode } : {}),
    ...(productName ? { productName } : {}),
    label: record.label as HistoryItem['label'],
    ...(sourceName ? { sourceName } : {}),
    ...(sourceId ? { sourceId } : {}),
    ...(record.asOf ? { asOf: record.asOf.toISOString() } : {}),
    checkedAt: record.checkedAt.toISOString(),
  };
};
