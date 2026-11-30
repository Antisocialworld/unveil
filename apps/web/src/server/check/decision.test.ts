import { describe, expect, it } from 'vitest';
import { RESULT_LABELS } from '@unveil/shared';
import { z } from 'zod';
import { decideCard } from './decision';
import type { AdapterReply, CheckInput, CheckSource } from './types';

const NOW = new Date('2026-11-30T10:00:00.000Z');

const source = (overrides: Partial<CheckSource> = {}): CheckSource => ({
  id: 'nafdac-greenbook',
  name: 'NAFDAC Greenbook',
  homeCountry: 'NG',
  market: 'NG',
  covers: ['drugs'],
  status: 'ACTIVE',
  sourceKind: 'REGULATOR',
  coverage: 'FULL',
  asOfSource: 'checked_on',
  cacheTtlMs: 24 * 60 * 60 * 1000,
  linkOutUrl: 'https://greenbook.nafdac.gov.ng/',
  linkAllowlist: ['https://greenbook.nafdac.gov.ng/'],
  rateLimitPerWindow: 10,
  idFormats: [/^[A-Z0-9]{2,3}-\d{4,6}[A-Z]?$/],
  responseSchema: z.custom<AdapterReply>(),
  query: async () => {
    throw new Error('not used in decision tests');
  },
  ...overrides,
});

const input = (overrides: Partial<CheckInput> = {}): CheckInput => ({
  category: 'drugs',
  market: 'NG',
  number: '04-0339',
  name: 'Sample product',
  maker: 'Sample maker',
  form: 'Tablet',
  confirmed: true,
  ...overrides,
});

const fullRecord = { productName: 'Sample product', holder: 'Sample maker', form: 'Tablet', number: '04-0339', recordStatus: 'active' };

describe('decideCard', () => {
  it('returns DETAILS_MISSING when the person typed none of name, maker and form', () => {
    const card = decideCard(
      source(),
      input({ name: undefined, maker: undefined, form: undefined }),
      { kind: 'match', record: fullRecord },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reasonCode).toBe('DETAILS_MISSING');
  });

  it('says No record found for a zero match with no details when coverage is FULL', () => {
    const card = decideCard(
      source(),
      input({ name: undefined, maker: undefined, form: undefined }),
      { kind: 'no_match' },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.none);
  });

  it('says Details differ from record when a compared field differs', () => {
    const card = decideCard(
      source(),
      input(),
      { kind: 'match', record: { ...fullRecord, holder: 'Another maker' } },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.differs);
    expect(card.differingFields).toContain('holder');
  });

  it('never says No record found when coverage is UNKNOWN', () => {
    const card = decideCard(source({ coverage: 'UNKNOWN' }), input(), { kind: 'no_match' }, NOW.toISOString());
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reasonCode).toBe('OUT_OF_SCOPE');
  });

  it('says No record found for a regulator with FULL coverage in the selected market', () => {
    const card = decideCard(source(), input(), { kind: 'no_match' }, NOW.toISOString());
    expect(card.label).toBe(RESULT_LABELS.none);
  });

  it('returns Could not check when the record status is not active', () => {
    const card = decideCard(
      source(),
      input(),
      { kind: 'match', record: { ...fullRecord, recordStatus: 'inactive' } },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reason).toContain('inactive');
  });

  it('returns Could not check when many records match', () => {
    const card = decideCard(source(), input(), { kind: 'many_matches' }, NOW.toISOString());
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reasonCode).toBe('MANY_MATCHES');
  });

  it('returns Could not check when the record expiry is earlier than today', () => {
    const card = decideCard(
      source(),
      input(),
      { kind: 'match', record: { ...fullRecord, expiry: '2020-01-01' } },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.unchecked);
  });

  it('shows the source country for a record from another country', () => {
    const card = decideCard(
      source({
        id: 'openfda',
        name: 'openFDA',
        homeCountry: 'US',
        coverage: 'PARTIAL',
        linkOutUrl: 'https://open.fda.gov/',
        linkAllowlist: ['https://open.fda.gov/'],
      }),
      input(),
      { kind: 'match', record: fullRecord },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.found);
    expect(card.country).toBe('US');
  });

  it('never gives a community source labels 1 to 3', () => {
    const community = source({
      id: 'openfoodfacts',
      name: 'Open Food Facts',
      homeCountry: 'GLOBAL',
      sourceKind: 'COMMUNITY',
      community: true,
      coverage: 'PARTIAL',
      linkOutUrl: 'https://world.openfoodfacts.org/',
      linkAllowlist: ['https://world.openfoodfacts.org/'],
    });
    const hit = decideCard(community, input(), { kind: 'match', record: fullRecord }, NOW.toISOString());
    const miss = decideCard(community, input(), { kind: 'no_match' }, NOW.toISOString());
    expect(hit.label).toBe(RESULT_LABELS.unchecked);
    expect(miss.label).toBe(RESULT_LABELS.unchecked);
  });

  it('keeps one label per source and no overall label', () => {
    const first = decideCard(source(), input(), { kind: 'match', record: fullRecord }, NOW.toISOString());
    const second = decideCard(
      source({ id: 'nafdac-irims', name: 'NAFDAC iRIMS', coverage: 'UNKNOWN' }),
      input(),
      { kind: 'no_match' },
      NOW.toISOString(),
    );
    expect([first.label, second.label]).toEqual([RESULT_LABELS.found, RESULT_LABELS.unchecked]);
  });

  it('says Registration record found when name, maker and form match after normalisation', () => {
    const card = decideCard(
      source(),
      input({ name: '  sample-product ', maker: 'SAMPLE MAKER', form: 'tablet!' }),
      { kind: 'match', record: fullRecord },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.found);
  });

  it('says Details differ from record when form differs', () => {
    const card = decideCard(
      source(),
      input({ form: 'Capsule' }),
      { kind: 'match', record: fullRecord },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.differs);
    expect(card.differingFields).toContain('form');
  });

  it('returns DETAILS_MISSING when form is missing on the record', () => {
    const card = decideCard(
      source(),
      input(),
      { kind: 'match', record: { ...fullRecord, form: undefined } },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reasonCode).toBe('DETAILS_MISSING');
  });

  it('never says No record found on zero match when source country differs from market', () => {
    const card = decideCard(
      source({ homeCountry: 'US' }),
      input({ market: 'NG' }),
      { kind: 'no_match' },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reasonCode).toBe('OUT_OF_SCOPE');
  });

  it('returns NOT_IDENTIFIED when the reply is not_identified', () => {
    const card = decideCard(source(), input(), { kind: 'not_identified' }, NOW.toISOString());
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reasonCode).toBe('NOT_IDENTIFIED');
  });

  it('returns Could not check with quoted status when reply is quoted_status', () => {
    const card = decideCard(
      source(),
      input(),
      { kind: 'quoted_status', status: 'withdrawn' },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reason).toContain('withdrawn');
  });

  it('prefers an Active unexpired row when several rows share a number', () => {
    const card = decideCard(
      source(),
      input(),
      {
        kind: 'many_rows',
        rows: [
          { ...fullRecord, recordStatus: 'Ongoing Renewal', expiry: '2026-03-28' },
          { ...fullRecord, recordStatus: 'Active', expiry: '2029-01-30' },
        ],
      },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.found);
    expect(card.expiry).toBe('2029-01-30');
  });

  it('uses the latest expiry row and quotes its status when no row is Active and unexpired', () => {
    const card = decideCard(
      source(),
      input(),
      {
        kind: 'many_rows',
        rows: [
          { ...fullRecord, recordStatus: 'Active', expiry: '2025-01-01' },
          { ...fullRecord, recordStatus: 'Ongoing Renewal', expiry: '2026-03-28' },
        ],
      },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.expiry).toBe('2026-03-28');
    expect(card.reason).toContain('Ongoing Renewal');
  });

  it('never treats Ongoing Renewal as Active', () => {
    const card = decideCard(
      source(),
      input(),
      { kind: 'match', record: { ...fullRecord, recordStatus: 'Ongoing Renewal', expiry: '2029-01-30' } },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reason).toContain('Ongoing Renewal');
  });

  it('returns Could not check with quoted status when dates are unknown', () => {
    const card = decideCard(
      source(),
      input(),
      { kind: 'match', record: { ...fullRecord, recordStatus: 'valid', datesUnknown: true } },
      NOW.toISOString(),
    );
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reason).toContain('valid');
  });

  it('never says No record found for zero rows from a PARTIAL source', () => {
    const card = decideCard(source({ coverage: 'PARTIAL' }), input(), { kind: 'no_match' }, NOW.toISOString());
    expect(card.label).toBe(RESULT_LABELS.unchecked);
    expect(card.reasonCode).toBe('OUT_OF_SCOPE');
  });
});
