import { describe, expect, it } from 'vitest';
import { readSaveHistoryPreference, updateSaveHistoryPreference } from './history-preference';

describe('history preference helpers', () => {
  it('reads saveHistory directly from the user record', () => {
    expect(readSaveHistoryPreference({ saveHistory: true })).toBe(true);
    expect(readSaveHistoryPreference({ saveHistory: false })).toBe(false);
  });

  it('updates saveHistory without touching existing history rows', async () => {
    const updates: unknown[] = [];
    const fakeDb = {
      user: {
        update: async (args: { where: { id: string }; data: { saveHistory: boolean } }) => {
          updates.push(args);
          return { saveHistory: args.data.saveHistory };
        },
      },
    };

    const result = await updateSaveHistoryPreference('user-1', false, fakeDb);
    expect(result).toBe(false);
    expect(updates).toEqual([{ where: { id: 'user-1' }, data: { saveHistory: false } }]);
  });
});
