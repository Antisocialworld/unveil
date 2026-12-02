import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GREENBOOK_ALLOWED_FIELDS,
  buildGreenbookMeta,
  parseGreenbookPage,
  sanitizeGreenbookRow,
  verifyGreenbookIntegrity,
} from './greenbook.mjs';

const readFixture = (name: string): unknown =>
  JSON.parse(readFileSync(resolve(process.cwd(), 'fixtures/nafdac/greenbook', name), 'utf8'));

describe('greenbook snapshot helpers', () => {
  it('keeps only allow-listed fields and drops extra fields and debug blocks', () => {
    const page = parseGreenbookPage(readFixture('found_03-6514.json'));
    expect(page.rows).toHaveLength(1);
    const keys = Object.keys(page.rows[0]!);
    expect(keys.sort()).toEqual([...GREENBOOK_ALLOWED_FIELDS].sort());
    expect((page.rows[0] as Record<string, unknown>).product_description).toBeUndefined();
  });

  it('strips trailing marks from product_name in found_A4-0469', () => {
    const page = parseGreenbookPage(readFixture('found_A4-0469_two_rows_NO_queries_block.json'));
    expect(page.rows).toHaveLength(2);
    expect(page.rows[0]?.product_name).not.toMatch(/##$/);
    const meta = buildGreenbookMeta({
      fetchedAt: '2026-12-01T00:00:00.000Z',
      rows: page.rows,
      recordsTotal: page.recordsTotal,
      requestCount: 1,
    });
    expect(meta.sharedNumberCount).toBe(1);
    expect(meta.countsByStatus).toEqual({ Active: 1, 'Ongoing Renewal': 1 });
  });

  it('nulls contact-like values in kept fields', () => {
    const row = sanitizeGreenbookRow({
      product_id: 42,
      product_name: 'Sample Product##',
      NAFDAC: 'A4-0469',
      applicant_name: 'contact@example.com',
      form_name: '+234 800 000 0000',
      strength: '08031234567',
      approval_date: '2024-01-30',
      expiry_date: '2029-01-30',
      status: 'Active',
      category_name: 'Drugs',
    });
    expect(row.product_name).toBe('Sample Product');
    expect(row.applicant_name).toBeNull();
    expect(row.form_name).toBeNull();
    expect(row.strength).toBeNull();
    expect(row.approval_date).toBe('2024-01-30');
    expect(row.NAFDAC).toBe('A4-0469');
  });

  it('fails integrity check on a short count or 0 rows when recordsTotal > 0', () => {
    const page = parseGreenbookPage(readFixture('not_found_ZZ-9999.json'));
    expect(verifyGreenbookIntegrity(page.rows.length, page.recordsTotal, page.recordsFiltered)).toBe(false);
    expect(verifyGreenbookIntegrity(0, 0, 0)).toBe(true);
    expect(verifyGreenbookIntegrity(9, 10, 10)).toBe(false);
    expect(verifyGreenbookIntegrity(10, 100, 10)).toBe(true);
  });
});
