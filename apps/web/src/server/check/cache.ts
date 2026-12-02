import type { Prisma } from '@prisma/client';
import { prisma as defaultPrisma } from '../prisma';

export const getCache = async (key: string, now = new Date(), prismaClient = defaultPrisma): Promise<unknown | null> => {
  const row = await prismaClient.checkCache.findUnique({ where: { key } }).catch(() => null);
  if (!row) return null;
  if (new Date(row.expiresAt).getTime() <= now.getTime()) {
    await prismaClient.checkCache.delete({ where: { key } }).catch(() => undefined);
    return null;
  }
  return row.value;
};

export const setCache = async (key: string, value: unknown, ttlMs: number, now = new Date(), prismaClient = defaultPrisma): Promise<void> => {
  if (!prismaClient.checkCache?.upsert) return;
  const expiresAt = new Date(now.getTime() + ttlMs);
  const sourceId = key.split(':')[0] ?? 'unknown';
  const jsonValue = value as Prisma.InputJsonValue;
  await prismaClient.checkCache.upsert({
    where: { key },
    create: { key, sourceId, value: jsonValue, expiresAt },
    update: { value: jsonValue, expiresAt },
  }).catch(() => undefined);
};

export const purgeSourceCache = async (sourceId: string, prismaClient = defaultPrisma): Promise<void> => {
  await prismaClient.checkCache.deleteMany({ where: { key: { startsWith: `${sourceId}:` } } }).catch(() => undefined);
};