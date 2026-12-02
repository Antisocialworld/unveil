import { describe, expect, it } from 'vitest';
import { historyItem } from '@unveil/shared';
import { toHistoryItem } from './history';

describe('toHistoryItem', () => {
  it('trims text fields and omits whitespace-only values', () => {
    const item = toHistoryItem({
      id: '22222222-2222-4222-8222-222222222222',
      category: 'drugs',
      number: ' A4-0469 ',
      barcode: '   ',
      productName: '  ',
      label: 'Registration record found',
      sourceName: ' NAFDAC Greenbook ',
      sourceId: '   ',
      asOf: null,
      checkedAt: new Date('2026-12-01T10:00:00.000Z'),
    });

    expect(item).toEqual({
      id: '22222222-2222-4222-8222-222222222222',
      category: 'drugs',
      number: 'A4-0469',
      label: 'Registration record found',
      sourceName: 'NAFDAC Greenbook',
      checkedAt: '2026-12-01T10:00:00.000Z',
    });
    expect(historyItem.safeParse(item).success).toBe(true);
  });
});
