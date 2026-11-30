import { checkBody, checkResponse } from '@unveil/shared';
import { apiRoute, fail, ok, parseJsonBody } from '../../../src/server/http';
import { MAX_ATTEMPTS, consumeRateLimit, rateLimitKeys } from '../../../src/server/rate-limit';
import { requireSession } from '../../../src/server/sessions';
import { runCheck } from '../../../src/server/check/runCheck';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = apiRoute('/api/check', checkResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.checkIp(context.shortenedIp), MAX_ATTEMPTS.checkIp))) {
    fail('RATE_LIMITED', 429);
  }
  const { user } = await requireSession(context.request);
  const body = await parseJsonBody(context.request, checkBody);
  const result = await runCheck(body, user.id, new Date(), undefined, context.requestId);
  return ok(result);
});