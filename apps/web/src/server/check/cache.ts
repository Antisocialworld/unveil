import { prisma as defaultPrisma } from '../prisma';

type CacheRow = {
  key: string;
  value: unknown;
  expiresAt: Date;
};

export const getCache = async (key: string, now = new Date(), prismaClient = defaultPrisma): Promise<unknown | null> => {
  const db = prismaClient as any;
  const row = await db.checkCache?.findUnique?.({ where: { key } }).catch(() => null);
  if (!row) return null;
  if (new Date(row.expiresAt).getTime() <= now.getTime()) {
    await db.checkCache?.delete?.({ where: { key } }).catch(() => undefined);
    return null;
  }
  return row.value;
};

export const setCache = async (key: string, value: unknown, ttlMs: number, now = new Date(), prismaClient = defaultPrisma): Promise<void> => {
  const db = prismaClient as any;
  if (!db.checkCache?.upsert) return;
  const expiresAt = new Date(now.getTime() + ttlMs);
  const sourceId = key.split(':')[0] ?? 'unknown';
  await db.checkCache.upsert({
    where: { key },
    create: { key, sourceId, value, expiresAt },
    update: { value, expiresAt },
  }).catch(() => undefined);
};

export const purgeSourceCache = async (sourceId: string, prismaClient = defaultPrisma): Promise<void> => {
  const db = prismaClient as any;
  await db.checkCache?.deleteMany?.({ where: { key: { startsWith: `${sourceId}:` } } }).catch(() => undefined);
};