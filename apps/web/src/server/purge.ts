import { PACK_DATA_RETENTION_DAYS, RETENTION_MONTHS, SECURITY_LOG_RETENTION_DAYS } from '@unveil/shared';
import { retentionCutoff, retentionDaysCutoff } from './http';
import { prisma as defaultPrisma } from './prisma';
import { RATE_LIMIT_RETENTION_MS } from './rate-limit';

export type PurgeSummary = {
  checkRecords: number;
  deletedAccounts: number;
  securityLogs: number;
  rateLimits: number;
  checkCache: number;
  packData: number;
};

export const purgeExpired = async (now = new Date(), prismaClient = defaultPrisma): Promise<PurgeSummary> => {
  const checkHistoryCutoff = retentionCutoff(now, RETENTION_MONTHS);
  const securityLogCutoff = retentionDaysCutoff(now, SECURITY_LOG_RETENTION_DAYS);
  const packDataCutoff = retentionDaysCutoff(now, PACK_DATA_RETENTION_DAYS);
  const rateLimitCutoff = new Date(now.getTime() - RATE_LIMIT_RETENTION_MS);
  const db = prismaClient as any;
  const [checkRecords, deletedAccounts, securityLogs, rateLimits, checkCache, packData] = await db.$transaction([
    db.checkRecord.deleteMany({ where: { checkedAt: { lt: checkHistoryCutoff } } }),
    db.deletedAccount.deleteMany({ where: { purgeAfter: { lte: now } } }),
    db.securityLog.deleteMany({ where: { createdAt: { lt: securityLogCutoff } } }),
    db.rateLimit.deleteMany({ where: { windowStart: { lt: rateLimitCutoff } } }),
    db.checkCache.deleteMany({ where: { expiresAt: { lte: now } } }),
    db.packData.deleteMany({ where: { createdAt: { lt: packDataCutoff } } }),
  ]);
  return {
    checkRecords: checkRecords.count,
    deletedAccounts: deletedAccounts.count,
    securityLogs: securityLogs.count,
    rateLimits: rateLimits.count,
    checkCache: checkCache.count,
    packData: packData.count,
  };
};
