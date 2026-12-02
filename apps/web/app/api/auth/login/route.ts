import { after } from 'next/server';
import { loginBody, loginResponse } from '@unveil/shared';
import { createAndStoreConfirmationCode, prismaEmailConfirmStore } from '../../../../src/server/email-confirmation';
import { apiRoute, fail, ok, parseJsonBody } from '../../../../src/server/http';
import { getMailer } from '../../../../src/server/mailer';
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
  const [failures, user] = await Promise.all([
    readRateLimit(rateLimitKeys.loginFailures(email)),
    prisma.user.findUnique({ where: { email } }),
  ]);
  if (failures >= MAX_ATTEMPTS.loginFailures) {
    fail('CREDENTIALS', 401);
  }

  const matched = user ? await verifySecret(user.passwordHash, body.password) : await verifyAgainstComparisonHash(body.password);
  if (!user || !matched) {
    await consumeRateLimit(rateLimitKeys.loginFailures(email), MAX_ATTEMPTS.loginFailures);
    fail('CREDENTIALS', 401);
  }

  const confirmedAt = user.emailConfirmedAt;
  if (!confirmedAt) {
    await clearRateLimit(rateLimitKeys.loginFailures(email));
    const now = new Date();
    const code = await createAndStoreConfirmationCode(prismaEmailConfirmStore, { userId: user.id, now });
    const mailer = getMailer();
    after(async () => {
      try {
        await mailer.sendSignupCode({ email: user.email, code, requestId: context.requestId });
      } catch (error) {
        console.error('login confirm mail failed', { requestId: context.requestId, error: error instanceof Error ? error.name : 'unknown' });
      }
    });
    return ok({ needsConfirmation: true as const });
  }

  const [, token] = await Promise.all([
    clearRateLimit(rateLimitKeys.loginFailures(email)),
    createSession(user.id, context.deviceType),
  ]);
  return ok({ token });
});
