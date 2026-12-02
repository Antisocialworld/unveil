import { confirmEmailBody, confirmEmailResponse } from '@unveil/shared';
import { prismaEmailConfirmStore, tryConfirmEmailCode } from '../../../../src/server/email-confirmation';
import { apiRoute, fail, ok, parseJsonBody } from '../../../../src/server/http';
import { dummyArgon2Work } from '../../../../src/server/passwords';
import { prisma } from '../../../../src/server/prisma';
import { MAX_ATTEMPTS, clearRateLimit, consumeRateLimit, rateLimitKeys } from '../../../../src/server/rate-limit';
import { createSession } from '../../../../src/server/sessions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = apiRoute('/api/auth/confirm-email', confirmEmailResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.confirmIp(context.shortenedIp), MAX_ATTEMPTS.confirmIp))) {
    fail('RATE_LIMITED', 429);
  }
  const body = await parseJsonBody(context.request, confirmEmailBody);
  const email = body.email.toLowerCase();
  if (!(await consumeRateLimit(rateLimitKeys.confirmAccount(email), MAX_ATTEMPTS.confirmAccount))) {
    fail('CONFIRM_TOO_MANY_TRIES', 429);
  }

  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) {
    await dummyArgon2Work(body.code);
    fail('CONFIRM_FAILED', 400);
  }

  const now = new Date();
  const decision = await tryConfirmEmailCode(prismaEmailConfirmStore, { userId: user.id, code: body.code, now });
  if (decision.status === 'failed') {
    if (decision.reason === 'EXPIRED') fail('CONFIRM_EXPIRED', 400);
    if (decision.reason === 'TOO_MANY_TRIES') fail('CONFIRM_TOO_MANY_TRIES', 429);
    fail('CONFIRM_FAILED', 400);
  }

  await prismaEmailConfirmStore.confirmUserAndCloseCodes(user.id, now);
  await clearRateLimit(rateLimitKeys.confirmAccount(email));
  const token = await createSession(user.id, context.deviceType);
  return ok({ token });
});
