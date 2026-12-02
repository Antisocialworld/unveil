import { PACK_DATA_RETENTION_DAYS, RETENTION_HISTORY_DAYS, SECURITY_LOG_RETENTION_DAYS } from '@unveil/shared';
import { retentionDaysCutoff } from './http';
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
  const checkHistoryCutoff = retentionDaysCutoff(now, RETENTION_HISTORY_DAYS);
  const securityLogCutoff = retentionDaysCutoff(now, SECURITY_LOG_RETENTION_DAYS);
  const packDataCutoff = retentionDaysCutoff(now, PACK_DATA_RETENTION_DAYS);
  const rateLimitCutoff = new Date(now.getTime() - RATE_LIMIT_RETENTION_MS);
  const [checkRecords, deletedAccounts, securityLogs, rateLimits, checkCache, packData] = await prismaClient.$transaction([
    prismaClient.checkRecord.deleteMany({ where: { checkedAt: { lt: checkHistoryCutoff } } }),
    prismaClient.deletedAccount.deleteMany({ where: { purgeAfter: { lte: now } } }),
    prismaClient.securityLog.deleteMany({ where: { createdAt: { lt: securityLogCutoff } } }),
    prismaClient.rateLimit.deleteMany({ where: { windowStart: { lt: rateLimitCutoff } } }),
    prismaClient.checkCache.deleteMany({ where: { expiresAt: { lte: now } } }),
    prismaClient.packData.deleteMany({ where: { createdAt: { lt: packDataCutoff } } }),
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
