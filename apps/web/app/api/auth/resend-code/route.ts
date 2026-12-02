import { after } from 'next/server';
import { COPY, messageResponse, resendCodeBody } from '@unveil/shared';
import {
  checkResendAllowed,
  createAndStoreConfirmationCode,
  prismaEmailConfirmStore,
} from '../../../../src/server/email-confirmation';
import { apiRoute, fail, ok, parseJsonBody } from '../../../../src/server/http';
import { getMailer } from '../../../../src/server/mailer';
import { dummyArgon2Work } from '../../../../src/server/passwords';
import { prisma } from '../../../../src/server/prisma';
import { MAX_ATTEMPTS, consumeRateLimit, rateLimitKeys } from '../../../../src/server/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = apiRoute('/api/auth/resend-code', messageResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.resendIp(context.shortenedIp), MAX_ATTEMPTS.resendIp))) {
    fail('RATE_LIMITED', 429);
  }
  const body = await parseJsonBody(context.request, resendCodeBody);
  const email = body.email.toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  const confirmedAt = user?.emailConfirmedAt ?? null;

  if (!user || confirmedAt !== null) {
    await dummyArgon2Work();
    return ok({ message: COPY.codeSent });
  }

  const now = new Date();
  const allowed = await checkResendAllowed(prismaEmailConfirmStore, { userId: user.id, now });
  if (!allowed.allowed) {
    if (allowed.reason === 'WAIT') fail('RESEND_WAIT', 429);
    fail('RESEND_CAP', 429);
  }

  const code = await createAndStoreConfirmationCode(prismaEmailConfirmStore, { userId: user.id, now });
  const mailer = getMailer();
  after(async () => {
    try {
      await mailer.sendSignupCode({ email: user.email, code, requestId: context.requestId });
    } catch (error) {
      console.error('resend mail failed', { requestId: context.requestId, error: error instanceof Error ? error.name : 'unknown' });
    }
  });

  return ok({ message: COPY.codeSent });
});
