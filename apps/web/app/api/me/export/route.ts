import { meExportResponse } from '@unveil/shared';
import { buildUserExport, packDataWhereForUser, toPackDataExportItem } from '../../../../src/server/export';
import { historyWhereForUser, toHistoryItem } from '../../../../src/server/history';
import { apiRoute, fail, ok } from '../../../../src/server/http';
import { prisma } from '../../../../src/server/prisma';
import { MAX_ATTEMPTS, consumeRateLimit, rateLimitKeys } from '../../../../src/server/rate-limit';
import { requireSession } from '../../../../src/server/sessions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = apiRoute('/api/me/export', meExportResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.exportIp(context.shortenedIp), MAX_ATTEMPTS.exportIp))) {
    fail('RATE_LIMITED', 429);
  }
  const { user } = await requireSession(context.request);
  const now = new Date();
  const [records, packRows] = await Promise.all([
    prisma.checkRecord.findMany({
      where: historyWhereForUser(user.id, now),
      orderBy: { checkedAt: 'desc' },
    }),
    prisma.packData.findMany({
      where: packDataWhereForUser(user.id, now),
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  return ok(buildUserExport(user, records.map(toHistoryItem), packRows.map(toPackDataExportItem)));
});
