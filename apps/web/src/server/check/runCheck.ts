import { COPY, checkBody, checkResponse, type CheckCard, type CheckResponse } from '@unveil/shared';
import { fail } from '../http';
import { prisma as defaultPrisma } from '../prisma';
import { getCache, purgeSourceCache, setCache } from './cache';
import { decideCard, uncheckedCard } from './decision';
import { consumeSourceLimit } from './limiter';
import { canQueryStatus, isHiddenStatus, isKillSwitched, sourceAcceptsInput, sourcesForInput } from './registry';
import type { CheckInput, CheckSource } from './types';

const cacheKey = (source: CheckSource, input: CheckInput): string => {
  const id = source.id === 'openfoodfacts' ? input.barcode ?? '' : input.number ?? '';
  return `${source.id}:${input.category}:${input.market}:${id}`;
};

const writePackData = async (
  input: CheckInput,
  userId: string,
  requestId: string,
  prismaClient = defaultPrisma,
): Promise<void> => {
  const db = prismaClient as any;
  if (!db.packData?.create) return;
  try {
    await db.packData.create({
      data: {
        userId,
        barcode: input.barcode,
        number: input.number,
        name: input.name,
        maker: input.maker,
        form: input.form,
      },
    });
  } catch (error) {
    // M5: log the request id and the error name only. No payload, no message.
    console.error('pack data write failed', { requestId, error: error instanceof Error ? error.name : 'unknown' });
  }
};

export const runCheck = async (
  raw: unknown,
  userId: string,
  now = new Date(),
  prismaClient = defaultPrisma,
  requestId = 'unknown',
): Promise<CheckResponse> => {
  const parsed = checkBody.safeParse(raw);
  if (!parsed.success) fail('INVALID_INPUT');
  const input = parsed.data as CheckInput;
  await writePackData(input, userId, requestId, prismaClient);
  const checkedOn = now.toISOString();
  const allSources = sourcesForInput(input);
  // M4: disabled, watch and agreement-pending sources never make a card or a count.
  const sources = allSources.filter((source) => !isHiddenStatus(source.status));

  const cards: CheckCard[] = [];
  for (const source of sources) {
    if (isKillSwitched(source.id) || source.status === 'WITHDRAWN') {
      await purgeSourceCache(source.id, prismaClient);
      cards.push(uncheckedCard(source, checkedOn, 'SOURCE_DOWN', undefined, input.market));
      continue;
    }
    if (!canQueryStatus(source.status) || source.status === 'LINK_OUT') {
      cards.push(uncheckedCard(source, checkedOn, 'LINK_ONLY', undefined, input.market));
      continue;
    }
    if (!sourceAcceptsInput(source, input)) {
      cards.push(uncheckedCard(source, checkedOn, 'NOT_IDENTIFIED', undefined, input.market));
      continue;
    }

    const key = cacheKey(source, input);
    const cached = await getCache(key, now, prismaClient);
    if (cached) {
      const safe = source.responseSchema.safeParse(cached);
      if (safe.success) {
        cards.push(decideCard(source, input, safe.data, checkedOn));
        continue;
      }
      await purgeSourceCache(source.id, prismaClient);
      cards.push(uncheckedCard(source, checkedOn, 'SOURCE_DOWN', undefined, input.market));
      continue;
    }

    let allowed = true;
    try {
      allowed = await consumeSourceLimit(source.id, source.rateLimitPerWindow, now);
    } catch {
      allowed = false;
    }
    if (!allowed) {
      cards.push(uncheckedCard(source, checkedOn, 'SOURCE_DOWN', undefined, input.market));
      continue;
    }

    try {
      const reply = await source.query(input);
      const safe = source.responseSchema.safeParse(reply);
      if (!safe.success) {
        cards.push(uncheckedCard(source, checkedOn, 'SOURCE_DOWN', undefined, input.market));
        continue;
      }
      await setCache(key, safe.data, source.cacheTtlMs, now, prismaClient);
      cards.push(decideCard(source, input, safe.data, checkedOn));
    } catch {
      cards.push(uncheckedCard(source, checkedOn, 'SOURCE_DOWN', undefined, input.market));
    }
  }

  const fallbackCode = sources.length > 0 ? 'LINK_ONLY' : 'OUT_OF_SCOPE';
  const fallbackSource = {
    id: 'unveil',
    name: COPY.sourceNotNamed,
    linkOutUrl: '',
    linkAllowlist: [],
    homeCountry: input.market,
    community: false,
  };
  const response: CheckResponse = {
    cards: cards.length > 0 ? cards : [uncheckedCard(fallbackSource, checkedOn, fallbackCode)],
  };
  const validated = checkResponse.safeParse(response);
  if (!validated.success) fail('GENERIC', 500);
  return validated.data;
};
