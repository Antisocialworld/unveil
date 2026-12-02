import { z } from 'zod';
import type { AdapterReply, CheckInput } from '../types';

export const linkOnlyReplySchema = z.object({
  kind: z.literal('not_identified'),
  asOf: z.string().datetime().optional(),
});

export const nafdacUserAgent = (): string => process.env.NAFDAC_USER_AGENT ?? '';

export const notImplementedAdapter = async (input: CheckInput): Promise<AdapterReply> => {
  void input;
  throw new Error('NotImplemented');
};

export const nafdacGuardedQuery = async (sourceId: string, input: CheckInput): Promise<AdapterReply> => {
  void sourceId;
  void input;
  // A4 guardrails: public pages only, no login/captcha bypass, one lookup per check,
  // low rate limit, User-Agent from the NAFDAC_USER_AGENT env name, kill switch.
  // No live parser lives here until the owner supplies formats and fixtures.
  if (!nafdacUserAgent()) throw new Error('NAFDAC_USER_AGENT_MISSING');
  throw new Error('NotImplemented');
};

const recordSchema = z.object({
  productName: z.string().optional(),
  number: z.string().optional(),
  holder: z.string().optional(),
  manufacturer: z.string().optional(),
  form: z.string().optional(),
  strength: z.string().optional(),
  approvalDate: z.string().optional(),
  expiry: z.string().optional(),
  recordStatus: z.string().optional(),
  datesUnknown: z.boolean().optional(),
}).strict();

export const nafdacBase = {
  homeCountry: 'NG',
  market: 'NG' as const,
  sourceKind: 'REGULATOR' as const,
  coverage: 'PARTIAL' as const,
  asOfSource: 'checked_on' as const,
  cacheTtlMs: 24 * 60 * 60 * 1000,
  rateLimitPerWindow: 10,
  responseSchema: z.union([
    z.object({ kind: z.literal('match'), record: recordSchema, asOf: z.string().datetime().optional(), differingFields: z.array(z.string()).optional() }).strict(),
    z.object({ kind: z.literal('many_rows'), rows: z.array(recordSchema).min(1), asOf: z.string().datetime().optional() }).strict(),
    z.object({ kind: z.literal('no_match'), asOf: z.string().datetime().optional() }).strict(),
    z.object({ kind: z.literal('many_matches'), asOf: z.string().datetime().optional() }).strict(),
    z.object({ kind: z.literal('quoted_status'), status: z.string(), asOf: z.string().datetime().optional(), record: recordSchema.optional() }).strict(),
    z.object({ kind: z.literal('not_identified'), asOf: z.string().datetime().optional() }).strict(),
  ]),
};
