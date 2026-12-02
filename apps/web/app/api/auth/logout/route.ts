import { COPY, logoutBody, messageResponse } from '@unveil/shared';
import { apiRoute, ok, parseJsonBody } from '../../../../src/server/http';
import { requireSession, revokeSession } from '../../../../src/server/sessions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = apiRoute('/api/auth/logout', messageResponse, async (context) => {
  await parseJsonBody(context.request, logoutBody);
  const { sessionId } = await requireSession(context.request, { skipTouch: true });
  await revokeSession(sessionId);
  return ok({ message: COPY.signedOut });
});
