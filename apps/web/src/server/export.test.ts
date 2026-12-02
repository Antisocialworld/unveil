import { describe, expect, it } from 'vitest';
import { meExportResponse } from '@unveil/shared';
import { buildUserExport, packDataWhereForUser, toPackDataExportItem } from './export';

describe('buildUserExport', () => {
  it('returns allowed user fields, 90-day history and 30-day packData while excluding secrets and internal fields', () => {
    const rawUser = {
      id: '11111111-1111-1111-1111-111111111111',
      email: 'person@example.test',
      passwordHash: '$argon2id$secret',
      ageGatePassed: true,
      avatarId: 'a1',
      market: 'NG',
      categories: ['drugs'],
      saveHistory: true,
      onboardedAt: new Date('2026-12-01T10:00:00.000Z'),
      createdAt: new Date('2026-11-30T10:00:00.000Z'),
      updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    };
    const history = [
      {
        id: '22222222-2222-4222-8222-222222222222',
        category: 'drugs' as const,
        number: 'A4-0469',
        label: 'Registration record found' as const,
        checkedAt: '2026-12-01T09:00:00.000Z',
      },
    ];
    const packData = [
      toPackDataExportItem({
        id: '33333333-3333-4333-8333-333333333333',
        barcode: '6156000152189',
        number: 'A4-0469',
        name: 'Sample Product',
        maker: 'Sample Maker',
        form: 'Tablet',
        createdAt: new Date('2026-12-01T09:00:00.000Z'),
      }),
    ];

    const exported = buildUserExport(rawUser, history, packData);
    expect(meExportResponse.safeParse(exported).success).toBe(true);
    expect(exported.user.email).toBe('person@example.test');
    expect(exported.history).toHaveLength(1);
    expect(exported.packData).toHaveLength(1);
    expect(exported.packData[0]?.number).toBe('A4-0469');
    const userRecord = exported.user as Record<string, unknown>;
    expect(userRecord.id).toBeUndefined();
    expect(userRecord.passwordHash).toBeUndefined();
    expect(userRecord.updatedAt).toBeUndefined();
  });

  it('computes a 30-day cutoff for packDataWhereForUser', () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    expect(packDataWhereForUser('user-1', now)).toEqual({
      userId: 'user-1',
      createdAt: { gte: new Date('2026-11-01T00:00:00.000Z') },
    });
  });

  it('trims whitespace-only PackData fields to omitted/null and passes schema', () => {
    const item = toPackDataExportItem({
      id: '33333333-3333-4333-8333-333333333333',
      barcode: '   ',
      number: ' A4-0469 ',
      name: '',
      maker: '  ',
      form: ' Tablet ',
      createdAt: new Date('2026-12-01T09:00:00.000Z'),
    });
    expect(item).toEqual({
      id: '33333333-3333-4333-8333-333333333333',
      number: 'A4-0469',
      form: 'Tablet',
      createdAt: '2026-12-01T09:00:00.000Z',
    });
    expect(meExportResponse.shape.packData.safeParse([item]).success).toBe(true);
  });
});
