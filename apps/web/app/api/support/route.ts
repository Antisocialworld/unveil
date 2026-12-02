import { supportContactResponse } from '@unveil/shared';
import { apiRoute, fail, ok } from '../../../src/server/http';
import { MAX_ATTEMPTS, consumeRateLimit, rateLimitKeys } from '../../../src/server/rate-limit';
import { readSupportContact } from '../../../src/server/support-contact';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = apiRoute('/api/support', supportContactResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.supportIp(context.shortenedIp), MAX_ATTEMPTS.supportIp))) {
    fail('RATE_LIMITED', 429);
  }
  return ok(readSupportContact());
});
