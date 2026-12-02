import { COPY, historyCreateBody, historyItem, historyListResponse, messageResponse } from '@unveil/shared';
import { HISTORY_MAX_ITEMS, historyWhereForUser, toHistoryItem } from '../../../src/server/history';
import { apiRoute, fail, ok, parseJsonBody } from '../../../src/server/http';
import { prisma } from '../../../src/server/prisma';
import { MAX_ATTEMPTS, consumeRateLimit, rateLimitKeys } from '../../../src/server/rate-limit';
import { requireSession } from '../../../src/server/sessions';

const HISTORY_MAX_PER_USER = 200;

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = apiRoute('/api/history', historyListResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.historyIp(context.shortenedIp), MAX_ATTEMPTS.historyIp))) {
    fail('RATE_LIMITED', 429);
  }
  const { user } = await requireSession(context.request);
  const records = await prisma.checkRecord.findMany({
    where: historyWhereForUser(user.id),
    orderBy: { checkedAt: 'desc' },
    take: HISTORY_MAX_ITEMS,
  });
  return ok({ items: records.map(toHistoryItem) });
});

export const POST = apiRoute('/api/history', historyItem, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.historyIp(context.shortenedIp), MAX_ATTEMPTS.historyIp))) {
    fail('RATE_LIMITED', 429);
  }
  const { user } = await requireSession(context.request);
  if (!user.saveHistory) {
    fail('INVALID_INPUT', 400);
  }
  const body = await parseJsonBody(context.request, historyCreateBody);
  const record = await prisma.$transaction(async (tx) => {
    const created = await tx.checkRecord.create({
      data: {
        userId: user.id,
        category: body.category,
        number: body.number,
        barcode: body.barcode,
        productName: body.productName,
        label: body.label,
        sourceName: body.sourceName,
        sourceId: body.sourceId,
        asOf: body.asOf ? new Date(body.asOf) : undefined,
        checkedAt: new Date(),
      },
    });
    const stale = await tx.checkRecord.findMany({
      where: { userId: user.id },
      orderBy: { checkedAt: 'desc' },
      skip: HISTORY_MAX_PER_USER,
      select: { id: true },
    });
    if (stale.length > 0) {
      await tx.checkRecord.deleteMany({ where: { id: { in: stale.map((row: { id: string }) => row.id) } } });
    }
    return created;
  });
  return ok(toHistoryItem(record));
});

export const DELETE = apiRoute('/api/history', messageResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.historyIp(context.shortenedIp), MAX_ATTEMPTS.historyIp))) {
    fail('RATE_LIMITED', 429);
  }
  const { user } = await requireSession(context.request);
  await prisma.checkRecord.deleteMany({ where: { userId: user.id } });
  return ok({ message: COPY.historyCleared });
});
