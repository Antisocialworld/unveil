import { onboardingBody, onboardingResponse } from '@unveil/shared';
import { apiRoute, ok, parseJsonBody } from '../../../src/server/http';
import { toMeResponse } from '../../../src/server/me';
import { requireSession } from '../../../src/server/sessions';
import { prisma } from '../../../src/server/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = apiRoute('/api/onboarding', onboardingResponse, async (context) => {
  const body = await parseJsonBody(context.request, onboardingBody);
  const { user } = await requireSession(context.request);
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      avatarId: body.avatarId,
      market: body.market ?? 'NG',
      categories: [...body.categories],
      onboardedAt: user.onboardedAt ?? new Date(),
    },
  });
  return ok(toMeResponse(updated));
});
