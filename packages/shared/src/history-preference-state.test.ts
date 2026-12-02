import { describe, expect, it } from 'vitest';
import { startSaveHistoryToggle } from './history-preference-state';

describe('startSaveHistoryToggle', () => {
  it('flips optimistically and preserves the previous value for rollback', () => {
    expect(startSaveHistoryToggle(true, false)).toEqual({
      optimisticValue: false,
      rollbackValue: true,
    });
    expect(startSaveHistoryToggle(false, true)).toEqual({
      optimisticValue: true,
      rollbackValue: false,
    });
  });
});
