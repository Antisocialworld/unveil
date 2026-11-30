import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseIrimsResponse } from './nafdacIrims';

const readFixture = (name: string): unknown =>
  JSON.parse(readFileSync(resolve(process.cwd(), 'fixtures/nafdac/irims', name), 'utf8'));

describe('parseIrimsResponse', () => {
  it('maps status valid with null dates to quoted_status and datesUnknown', () => {
    const reply = parseIrimsResponse(readFixture('found_A4-0469.json'));
    expect(reply.kind).toBe('quoted_status');
    if (reply.kind === 'quoted_status') {
      expect(reply.status).toBe('valid');
      expect(reply.record?.number).toBe('A4-0469');
      expect(reply.record?.expiry).toBeUndefined();
      expect(reply.record?.datesUnknown).toBe(true);
    }
  });

  it('maps not_found_ZZ-9999 to no_match', () => {
    const reply = parseIrimsResponse(readFixture('not_found_ZZ-9999.json'));
    expect(reply).toEqual({ kind: 'no_match' });
  });

  it('maps not_found_A1-7110_but_listed_in_food_db to no_match', () => {
    const reply = parseIrimsResponse(readFixture('not_found_A1-7110_but_listed_in_food_db.json'));
    expect(reply).toEqual({ kind: 'no_match' });
  });
});
