import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseGreenbookResponse } from './nafdacGreenbook';

const readFixture = (name: string): unknown =>
  JSON.parse(readFileSync(resolve(process.cwd(), 'fixtures/nafdac/greenbook', name), 'utf8'));

describe('parseGreenbookResponse', () => {
  it('parses a single exact-number match from found_03-6514', () => {
    const reply = parseGreenbookResponse(readFixture('found_03-6514.json'), '03-6514');
    expect(reply.kind).toBe('match');
    if (reply.kind === 'match') {
      expect(reply.record.number).toBe('03-6514');
      expect(reply.record.recordStatus).toBe('Active');
      expect(reply.record.expiry).toBe('2029-02-27');
    }
  });

  it('returns both exact-number rows and strips trailing marks from found_A4-0469', () => {
    const reply = parseGreenbookResponse(readFixture('found_A4-0469_two_rows_NO_queries_block.json'), 'a4-0469');
    expect(reply.kind).toBe('many_rows');
    if (reply.kind === 'many_rows') {
      expect(reply.rows).toHaveLength(2);
      expect(reply.rows[0]?.productName).not.toMatch(/##$/);
      expect(reply.rows.map((row) => row.recordStatus)).toEqual(['Active', 'Ongoing Renewal']);
    }
  });

  it('returns no_match for not_found_ZZ-9999', () => {
    const reply = parseGreenbookResponse(readFixture('not_found_ZZ-9999.json'), 'ZZ-9999');
    expect(reply).toEqual({ kind: 'no_match' });
  });
});
