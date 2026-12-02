import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  FOOD_ALLOWED_FIELDS,
  buildFoodMeta,
  convertDdMmYyyyToIso,
  parseFoodResponse,
  sanitizeFoodRow,
} from './food.mjs';

const readFixture = (): unknown =>
  JSON.parse(readFileSync(resolve(process.cwd(), 'fixtures/nafdac/food/extract_found_and_expired.json'), 'utf8'));

describe('food snapshot helpers', () => {
  it('converts dd/mm/yyyy dates to ISO yyyy-mm-dd and rejects invalid dates', () => {
    expect(convertDdMmYyyyToIso('19/12/2024')).toBe('2024-12-19');
    expect(convertDdMmYyyyToIso('24/08/2027')).toBe('2027-08-24');
    expect(convertDdMmYyyyToIso('31/02/2024')).toBeNull();
    expect(convertDdMmYyyyToIso('')).toBeNull();
  });

  it('keeps only allow-listed fields and converts dates on extract_found_and_expired', () => {
    const parsed = parseFoodResponse(readFixture());
    expect(parsed.rows).toHaveLength(2);
    const keys = Object.keys(parsed.rows[0]!);
    expect(keys.sort()).toEqual([...FOOD_ALLOWED_FIELDS].sort());
    expect(parsed.rows[0]?.expirydate).toBe('2024-12-19');
    expect(parsed.rows[1]?.expirydate).toBe('2027-08-24');
    expect((parsed.rows[0] as Record<string, unknown>).address).toBeUndefined();
    expect((parsed.rows[0] as Record<string, unknown>).manufactureraddress).toBeUndefined();

    const meta = buildFoodMeta({
      fetchedAt: '2026-12-01T00:00:00.000Z',
      rows: parsed.rows,
      requestCount: 2,
    });
    expect(meta.rowCount).toBe(2);
  });

  it('nulls contact-like values in kept fields', () => {
    const row = sanitizeFoodRow({
      value: {
        productname: 'Sample Food',
        nafdacnumber: 'A1-7110',
        category: 'Food',
        subcategory: 'Coffee',
        applicantname: 'info@example.com',
        manufacturer: '+234 800 000 0000',
        issuedate: '24/08/2022',
        expirydate: '24/08/2027',
        year: '2022',
      },
    });
    expect(row.applicantname).toBeNull();
    expect(row.manufacturer).toBeNull();
    expect(row.issuedate).toBe('2022-08-24');
    expect(row.expirydate).toBe('2027-08-24');
  });

  it('parses all rows without applying any artificial row cap', () => {
    const many = Array.from({ length: 3005 }, (_, i) => ({
      value: { productname: `Item ${i}`, nafdacnumber: `A1-${1000 + i}`, category: 'Food' },
    }));
    const parsed = parseFoodResponse({ data: many });
    expect(parsed.rows).toHaveLength(3005);
  });
});
