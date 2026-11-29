import { loginBody, loginResponse } from '@unveil/shared';
import { apiRoute, fail, ok, parseJsonBody } from '../../../../src/server/http';
import { verifyAgainstComparisonHash, verifySecret } from '../../../../src/server/passwords';
import { prisma } from '../../../../src/server/prisma';
import {
  MAX_ATTEMPTS,
  clearRateLimit,
  consumeRateLimit,
  rateLimitKeys,
  readRateLimit,
} from '../../../../src/server/rate-limit';
import { createSession } from '../../../../src/server/sessions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = apiRoute('/api/auth/login', loginResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.loginIp(context.shortenedIp), MAX_ATTEMPTS.loginIp))) {
    fail('RATE_LIMITED', 429);
  }
  const body = await parseJsonBody(context.request, loginBody);
  const email = body.email.toLowerCase();
  if ((await readRateLimit(rateLimitKeys.loginFailures(email))) >= MAX_ATTEMPTS.loginFailures) {
    fail('CREDENTIALS', 401);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const matched = user ? await verifySecret(user.passwordHash, body.password) : await verifyAgainstComparisonHash(body.password);
  if (!user || !matched) {
    await consumeRateLimit(rateLimitKeys.loginFailures(email), MAX_ATTEMPTS.loginFailures);
    fail('CREDENTIALS', 401);
  }

  await clearRateLimit(rateLimitKeys.loginFailures(email));
  const token = await createSession(user.id, context.deviceType);
  return ok({ token });
});
