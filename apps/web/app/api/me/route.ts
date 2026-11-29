import { meResponse } from '@unveil/shared';
import { apiRoute, ok } from '../../../src/server/http';
import { toMeResponse } from '../../../src/server/me';
import { requireSession } from '../../../src/server/sessions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = apiRoute('/api/me', meResponse, async (context) => {
  const { user } = await requireSession(context.request);
  return ok(toMeResponse(user));
});
