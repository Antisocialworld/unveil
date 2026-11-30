import type { CategoryId, CheckReasonCode, MarketId } from '@unveil/shared';
import type { z } from 'zod';

export type SourceStatus =
  | 'ACTIVE'
  | 'LINK_OUT'
  | 'DISABLED'
  | 'AGREEMENT_PENDING'
  | 'WATCH'
  | 'WITHDRAWN';

export type Coverage = 'FULL' | 'PARTIAL' | 'UNKNOWN';
export type SourceKind = 'REGULATOR' | 'COMMUNITY';

export type CheckInput = {
  category: CategoryId;
  market: MarketId;
  number?: string;
  barcode?: string;
  name?: string;
  maker?: string;
  form?: string;
  confirmed: true;
};

export type RecordFields = {
  productName?: string;
  number?: string;
  barcode?: string;
  holder?: string;
  manufacturer?: string;
  form?: string;
  strength?: string;
  approvalDate?: string;
  expiry?: string;
  recordStatus?: string;
  datesUnknown?: boolean;
};

export type AdapterReply =
  | { kind: 'match'; record: RecordFields; asOf?: string; differingFields?: string[] }
  | { kind: 'many_rows'; rows: RecordFields[]; asOf?: string }
  | { kind: 'no_match'; asOf?: string }
  | { kind: 'many_matches'; asOf?: string }
  | { kind: 'quoted_status'; status: string; asOf?: string; record?: RecordFields }
  | { kind: 'not_identified'; asOf?: string };

export type SourceCard = {
  sourceId: string;
  sourceName: string;
  label: 'Registration record found' | 'No record found' | 'Details differ from record' | 'Could not check';
  reasonCode?: CheckReasonCode;
  reason?: string;
  asOf?: string;
  checkedOn: string;
  country?: string;
  sourceUrl?: string;
  productName?: string;
  number?: string;
  barcode?: string;
  holder?: string;
  form?: string;
  expiry?: string;
  differingFields?: string[];
  recordStatus?: string;
  isCommunity?: boolean;
  attribution?: string;
};

export type CheckSource = {
  id: string;
  name: string;
  homeCountry: string;
  market: MarketId | 'GLOBAL';
  covers: CategoryId[];
  status: SourceStatus;
  sourceKind: SourceKind;
  coverage: Coverage;
  asOfSource: 'provider' | 'checked_on';
  cacheTtlMs: number;
  linkOutUrl: string;
  linkAllowlist: string[];
  rateLimitPerWindow: number;
  idFormats: RegExp[];
  community?: boolean;
  attribution?: string;
  info?: string;
  query: (input: CheckInput) => Promise<AdapterReply>;
  responseSchema: z.ZodType<AdapterReply>;
};