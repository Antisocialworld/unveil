import {
  PACK_DATA_RETENTION_DAYS,
  type AvatarId,
  type CategoryId,
  type HistoryItem,
  type MarketId,
  type MeExportResponse,
  type PackDataExportItem,
} from '@unveil/shared';
import { retentionDaysCutoff } from './http';

export type ExportableUser = {
  email: string;
  ageGatePassed: boolean;
  avatarId: string | null;
  market: string | null;
  categories: string[];
  saveHistory?: boolean;
  onboardedAt: Date | null;
  createdAt: Date;
};

export const packDataWhereForUser = (userId: string, now = new Date()) => ({
  userId,
  createdAt: { gte: retentionDaysCutoff(now, PACK_DATA_RETENTION_DAYS) },
});

const trimOrNull = (value: string | null): string | null => {
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

export const toPackDataExportItem = (row: {
  id: string;
  barcode: string | null;
  number: string | null;
  name: string | null;
  maker: string | null;
  form: string | null;
  createdAt: Date;
}): PackDataExportItem => {
  const barcode = trimOrNull(row.barcode);
  const number = trimOrNull(row.number);
  const name = trimOrNull(row.name);
  const maker = trimOrNull(row.maker);
  const form = trimOrNull(row.form);
  return {
    id: row.id,
    ...(barcode ? { barcode } : {}),
    ...(number ? { number } : {}),
    ...(name ? { name } : {}),
    ...(maker ? { maker } : {}),
    ...(form ? { form } : {}),
    createdAt: row.createdAt.toISOString(),
  };
};

export const buildUserExport = (
  user: ExportableUser,
  history: HistoryItem[],
  packData: PackDataExportItem[] = [],
): MeExportResponse => ({
  user: {
    email: user.email,
    ageGatePassed: user.ageGatePassed,
    avatarId: user.avatarId as AvatarId | null,
    market: user.market as MarketId | null,
    categories: user.categories as CategoryId[],
    saveHistory: user.saveHistory ?? true,
    onboardedAt: user.onboardedAt ? user.onboardedAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  },
  history,
  packData,
});
