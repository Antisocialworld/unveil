import { z } from 'zod';
import type { CheckSource } from '../types';

const replySchema = z.union([
  z.object({ kind: z.literal('match'), record: z.object({ productName: z.string().optional(), number: z.string().optional(), holder: z.string().optional(), form: z.string().optional(), recordStatus: z.string().optional() }).strict(), asOf: z.string().datetime().optional() }).strict(),
  z.object({ kind: z.literal('no_match'), asOf: z.string().datetime().optional() }).strict(),
  z.object({ kind: z.literal('not_identified'), asOf: z.string().datetime().optional() }).strict(),
]);

export const openFdaSource: CheckSource = {
  id: 'openfda',
  name: 'openFDA',
  homeCountry: 'US',
  market: 'GLOBAL',
  covers: ['drugs'],
  status: 'DISABLED', // Owner must supply id_formats (NDC) and OPENFDA_API_KEY.
  sourceKind: 'REGULATOR',
  coverage: 'PARTIAL',
  asOfSource: 'checked_on',
  cacheTtlMs: 24 * 60 * 60 * 1000,
  linkOutUrl: 'https://open.fda.gov/',
  linkAllowlist: ['https://open.fda.gov/'],
  rateLimitPerWindow: 20,
  idFormats: [],
  responseSchema: replySchema,
  async query() {
    throw new Error('OPENFDA_DISABLED');
  },
};