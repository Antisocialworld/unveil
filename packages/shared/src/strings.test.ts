import { describe, expect, it } from 'vitest';
import { lintStrings } from './banned-words';
import { USER_VISIBLE_STRINGS } from './copy';
import { ERROR_MESSAGES } from './errors';
import { RESULT_LABEL_VALUES } from './labels';

describe('user-facing strings', () => {
  it('contains no banned word', () => {
    const strings = [...USER_VISIBLE_STRINGS, ...RESULT_LABEL_VALUES, ...Object.values(ERROR_MESSAGES)];
    expect(lintStrings(strings)).toEqual([]);
  });

  it('detects a banned word as a whole word, ignoring case', () => {
    expect(lintStrings(['A Real answer', 'genuinely', 'Trust us'])).toEqual(['A Real answer', 'Trust us']);
  });
});
