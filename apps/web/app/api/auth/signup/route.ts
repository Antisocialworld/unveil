import { after } from 'next/server';
import { signupBody, signupResponse } from '@unveil/shared';
import { passesAgeGate } from '../../../../src/server/age';
import { createAndStoreConfirmationCode, prismaEmailConfirmStore } from '../../../../src/server/email-confirmation';
import { apiRoute, fail, ok, parseJsonBody } from '../../../../src/server/http';
import { getMailer } from '../../../../src/server/mailer';
import { hashSecret } from '../../../../src/server/passwords';
import { isUniqueViolation, prisma } from '../../../../src/server/prisma';
import { MAX_ATTEMPTS, consumeRateLimit, rateLimitKeys } from '../../../../src/server/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = apiRoute('/api/auth/signup', signupResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.signupIp(context.shortenedIp), MAX_ATTEMPTS.signupIp))) {
    fail('RATE_LIMITED', 429);
  }
  const body = await parseJsonBody(context.request, signupBody);
  if (!passesAgeGate(body.dateOfBirth)) fail('AGE_NOT_MET', 403);

  const email = body.email.toLowerCase();
  const passwordHash = await hashSecret(body.password);
  let user: { id: string; email: string };
  try {
    user = await prisma.user.create({ data: { email, passwordHash, ageGatePassed: true }, select: { id: true, email: true } });
  } catch (error) {
    if (isUniqueViolation(error)) fail('EMAIL_IN_USE', 409);
    throw error;
  }

  const now = new Date();
  const code = await createAndStoreConfirmationCode(prismaEmailConfirmStore, { userId: user.id, now });
  const mailer = getMailer();
  after(async () => {
    try {
      await mailer.sendSignupCode({ email: user.email, code, requestId: context.requestId });
    } catch (error) {
      console.error('signup mail failed', { requestId: context.requestId, error: error instanceof Error ? error.name : 'unknown' });
    }
  });

  return ok({ needsConfirmation: true as const });
});
