import { afterEach, describe, expect, it } from 'vitest';
import { passesAgeGate } from './age';

const original = process.env.MIN_AGE;

afterEach(() => {
  if (original === undefined) delete process.env.MIN_AGE;
  else process.env.MIN_AGE = original;
});

const yearsAgo = (years: number): string => {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - years);
  return date.toISOString().slice(0, 10);
};

describe('age gate', () => {
  it('passes only at or above the configured minimum', () => {
    process.env.MIN_AGE = '18';
    expect(passesAgeGate(yearsAgo(18))).toBe(true);
    expect(passesAgeGate(yearsAgo(17))).toBe(false);
  });
});
