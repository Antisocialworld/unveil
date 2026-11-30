import { RETENTION_MONTHS, type CategoryId, type HistoryItem } from '@unveil/shared';
import { retentionCutoff } from './http';

export const HISTORY_MAX_ITEMS = 50;

export const historyWhereForUser = (userId: string, now = new Date()) => ({
  userId,
  checkedAt: { gte: retentionCutoff(now, RETENTION_MONTHS) },
});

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
}): HistoryItem => ({
  id: record.id,
  category: record.category as CategoryId,
  ...(record.number ? { number: record.number } : {}),
  ...(record.barcode ? { barcode: record.barcode } : {}),
  ...(record.productName ? { productName: record.productName } : {}),
  label: record.label as HistoryItem['label'],
  ...(record.sourceName ? { sourceName: record.sourceName } : {}),
  ...(record.sourceId ? { sourceId: record.sourceId } : {}),
  ...(record.asOf ? { asOf: record.asOf.toISOString() } : {}),
  checkedAt: record.checkedAt.toISOString(),
});
