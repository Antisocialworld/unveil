import { z } from 'zod';
import { COPY } from '@unveil/shared';
import type { CheckSource } from '../types';
import { OFF_GLOBAL_LIMIT_PER_MINUTE, consumeGlobalMinuteLimit } from '../limiter';

const replySchema = z.union([
  z.object({ kind: z.literal('match'), record: z.object({ productName: z.string().optional(), barcode: z.string().optional(), holder: z.string().optional(), form: z.string().optional() }).strict(), asOf: z.string().datetime().optional() }).strict(),
  z.object({ kind: z.literal('no_match'), asOf: z.string().datetime().optional() }).strict(),
  z.object({ kind: z.literal('not_identified'), asOf: z.string().datetime().optional() }).strict(),
]);

export const openFoodFactsSource: CheckSource = {
  id: 'openfoodfacts',
  name: 'Open Food Facts',
  homeCountry: 'GLOBAL',
  market: 'GLOBAL',
  covers: ['food', 'drinks'],
  status: 'DISABLED', // Disabled until OFF official API fields/endpoints are confirmed from official docs in-repo.
  sourceKind: 'COMMUNITY',
  coverage: 'PARTIAL',
  asOfSource: 'checked_on',
  cacheTtlMs: 24 * 60 * 60 * 1000,
  linkOutUrl: 'https://world.openfoodfacts.org/',
  linkAllowlist: ['https://world.openfoodfacts.org/'],
  rateLimitPerWindow: 15,
  idFormats: [/^\d{8,14}$/],
  community: true,
  attribution: 'Data from Open Food Facts contributors, ODbL.',
  info: COPY.checkReasonOutOfScope,
  responseSchema: replySchema,
  async query(input) {
    if (!input.barcode) return { kind: 'not_identified' };
    if (!process.env.OFF_USER_AGENT) throw new Error('OFF_DISABLED');
    const allowed = await consumeGlobalMinuteLimit('off:global:products', OFF_GLOBAL_LIMIT_PER_MINUTE);
    if (!allowed) throw new Error('OFF_RATE_LIMIT');
    // Endpoint/fields intentionally not guessed; owner must confirm official OFF API docs.
    throw new Error('OFF_DISABLED');
  },
};