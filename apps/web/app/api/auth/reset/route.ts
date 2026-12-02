import { COPY, messageResponse, resetBody } from '@unveil/shared';
import { apiRoute, fail, ok, parseJsonBody } from '../../../../src/server/http';
import { dummyArgon2Work, hashSecret } from '../../../../src/server/passwords';
import { prisma } from '../../../../src/server/prisma';
import { MAX_ATTEMPTS, clearRateLimit, consumeRateLimit, rateLimitKeys } from '../../../../src/server/rate-limit';
import { PASSWORD_RESET_PURPOSE, prismaResetAttemptStore, tryResetCode } from '../../../../src/server/reset-attempts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = apiRoute('/api/auth/reset', messageResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.resetIp(context.shortenedIp), MAX_ATTEMPTS.resetIp))) {
    fail('RATE_LIMITED', 429);
  }
  const body = await parseJsonBody(context.request, resetBody);
  const email = body.email.toLowerCase();
  if (!(await consumeRateLimit(rateLimitKeys.resetAccount(email), MAX_ATTEMPTS.resetAccount))) {
    fail('RATE_LIMITED', 429);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    await dummyArgon2Work(body.code);
    fail('RESET_FAILED');
  }

  const now = new Date();
  const decision = await tryResetCode(prismaResetAttemptStore, { userId: user.id, code: body.code, now });
  if (decision.status === 'failed') fail('RESET_FAILED');

  const passwordHash = await hashSecret(body.newPassword);
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    prisma.passwordReset.updateMany({
      where: { userId: user.id, purpose: PASSWORD_RESET_PURPOSE, usedAt: null },
      data: { usedAt: now },
    }),
    prisma.session.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: now } }),
  ]);
  await clearRateLimit(rateLimitKeys.resetAccount(email));

  return ok({ message: COPY.passwordChanged });
});
