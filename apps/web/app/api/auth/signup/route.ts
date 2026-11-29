import { signupBody, signupResponse } from '@unveil/shared';
import { passesAgeGate } from '../../../../src/server/age';
import { apiRoute, fail, ok, parseJsonBody } from '../../../../src/server/http';
import { hashSecret } from '../../../../src/server/passwords';
import { isUniqueViolation, prisma } from '../../../../src/server/prisma';
import { MAX_ATTEMPTS, consumeRateLimit, rateLimitKeys } from '../../../../src/server/rate-limit';
import { createSession } from '../../../../src/server/sessions';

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
  try {
    const user = await prisma.user.create({ data: { email, passwordHash, ageGatePassed: true } });
    const token = await createSession(user.id, context.deviceType);
    return ok({ token });
  } catch (error) {
    if (isUniqueViolation(error)) fail('EMAIL_IN_USE', 409);
    throw error;
  }
});
