import { COPY, deleteAccountBody, meResponse, messageResponse } from '@unveil/shared';
import { deleteAccountForUser } from '../../../src/server/delete-account';
import { apiRoute, fail, ok, parseJsonBody } from '../../../src/server/http';
import { verifySecret } from '../../../src/server/passwords';
import { MAX_ATTEMPTS, clearRateLimit, consumeRateLimit, rateLimitKeys, readRateLimit } from '../../../src/server/rate-limit';
import { requireSession } from '../../../src/server/sessions';
import { toMeResponse } from '../../../src/server/me';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = apiRoute('/api/me', meResponse, async (context) => {
  const { user } = await requireSession(context.request);
  return ok(toMeResponse(user));
});

export const DELETE = apiRoute('/api/me', messageResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.deleteIp(context.shortenedIp), MAX_ATTEMPTS.deleteIp))) {
    fail('RATE_LIMITED', 429);
  }
  const { user } = await requireSession(context.request);
  const body = await parseJsonBody(context.request, deleteAccountBody);
  const email = user.email.toLowerCase();
  if ((await readRateLimit(rateLimitKeys.loginFailures(email))) >= MAX_ATTEMPTS.loginFailures) {
    fail('CREDENTIALS', 401);
  }
  const matched = await verifySecret(user.passwordHash, body.password);
  if (!matched) {
    await consumeRateLimit(rateLimitKeys.loginFailures(email), MAX_ATTEMPTS.loginFailures);
    fail('CREDENTIALS', 401);
  }
  await clearRateLimit(rateLimitKeys.loginFailures(email));
  await deleteAccountForUser({ userId: user.id, email: user.email });
  return ok({ message: COPY.accountDeleted });
});
