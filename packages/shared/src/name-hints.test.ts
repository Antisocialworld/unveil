import { describe, expect, it } from 'vitest';
import { NAME_HINT_ENABLED } from './config';
import { pickNameHints } from './name-hints';

describe('pickNameHints', () => {
  const rows = [
    { name: 'Amatem Forte Tablets', number: 'A4-3489', holder: 'Holder A', extra: 'ignored' },
    { name: 'Amatem 20/120 Softgel', number: 'B4-0953', holder: 'Holder B' },
    { name: 'Amatem Extra', number: 'C4-0001', holder: 'Holder C' },
    { name: 'Amatem Fourth', number: 'C4-0002', holder: 'Holder D' },
  ];

  it('is disabled by default until PRD A4 is amended', () => {
    expect(NAME_HINT_ENABLED).toBe(false);
  });

  it('returns empty when no name is typed', () => {
    expect(pickNameHints(rows, undefined)).toEqual([]);
    expect(pickNameHints(rows, '   ')).toEqual([]);
  });

  it('matches case-insensitively, caps at 3, and returns name, number and holder only', () => {
    expect(pickNameHints(rows, 'amatem')).toEqual([
      { name: 'Amatem Forte Tablets', number: 'A4-3489', holder: 'Holder A' },
      { name: 'Amatem 20/120 Softgel', number: 'B4-0953', holder: 'Holder B' },
      { name: 'Amatem Extra', number: 'C4-0001', holder: 'Holder C' },
    ]);
  });
});
