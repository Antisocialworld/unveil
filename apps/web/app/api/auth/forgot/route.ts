import { after } from 'next/server';
import { CONFIRMATION_CODE_LIFETIME_MINUTES, RESET_SENT_MESSAGE, forgotBody, messageResponse } from '@unveil/shared';
import { apiRoute, fail, ok, parseJsonBody } from '../../../../src/server/http';
import { getMailer } from '../../../../src/server/mailer';
import { dummyArgon2Work, hashSecret } from '../../../../src/server/passwords';
import { prisma } from '../../../../src/server/prisma';
import { MAX_ATTEMPTS, consumeRateLimit, rateLimitKeys } from '../../../../src/server/rate-limit';
import { createResetCode } from '../../../../src/server/tokens';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const codeLifetimeMs = CONFIRMATION_CODE_LIFETIME_MINUTES * 60_000;

export const POST = apiRoute('/api/auth/forgot', messageResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.forgotIp(context.shortenedIp), MAX_ATTEMPTS.forgotIp))) {
    fail('RATE_LIMITED', 429);
  }
  const body = await parseJsonBody(context.request, forgotBody);
  const mailer = getMailer();
  const email = body.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });

  let mail: { email: string; requestId: string; code?: string };
  if (user) {
    const now = new Date();
    await prisma.passwordReset.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: now },
    });
    const code = createResetCode();
    const codeHash = await hashSecret(code);
    await prisma.passwordReset.create({
      data: { userId: user.id, codeHash, expiresAt: new Date(now.getTime() + codeLifetimeMs) },
    });
    mail = { email: user.email, code, requestId: context.requestId };
  } else {
    await dummyArgon2Work();
    mail = { email, requestId: context.requestId };
  }

  after(async () => {
    try {
      await mailer.sendPasswordResetCode(mail);
    } catch (error) {
      console.error('forgot mail failed', { requestId: context.requestId, error: error instanceof Error ? error.name : 'unknown' });
    }
  });

  return ok({ message: RESET_SENT_MESSAGE });
});
