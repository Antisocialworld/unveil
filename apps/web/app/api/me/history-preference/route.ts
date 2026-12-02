import { historyPreferenceBody, historyPreferenceResponse } from '@unveil/shared';
import { readSaveHistoryPreference, updateSaveHistoryPreference } from '../../../../src/server/history-preference';
import { apiRoute, fail, ok, parseJsonBody } from '../../../../src/server/http';
import { MAX_ATTEMPTS, consumeRateLimit, rateLimitKeys } from '../../../../src/server/rate-limit';
import { requireSession } from '../../../../src/server/sessions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = apiRoute('/api/me/history-preference', historyPreferenceResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.historyPrefIp(context.shortenedIp), MAX_ATTEMPTS.historyPrefIp))) {
    fail('RATE_LIMITED', 429);
  }
  const { user } = await requireSession(context.request);
  return ok({ saveHistory: readSaveHistoryPreference(user) });
});

export const PATCH = apiRoute('/api/me/history-preference', historyPreferenceResponse, async (context) => {
  if (!(await consumeRateLimit(rateLimitKeys.historyPrefIp(context.shortenedIp), MAX_ATTEMPTS.historyPrefIp))) {
    fail('RATE_LIMITED', 429);
  }
  const { user } = await requireSession(context.request);
  const body = await parseJsonBody(context.request, historyPreferenceBody);
  const saveHistory = await updateSaveHistoryPreference(user.id, body.saveHistory);
  return ok({ saveHistory });
});
