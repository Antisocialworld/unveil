import { describe, expect, it } from 'vitest';
import { errorResponse, loginBody, onboardingBody, resetBody, signupBody } from './schemas';

const futureYear = new Date().getUTCFullYear() + 1;

describe('shared request schemas', () => {
  it('accepts a plain signup body', () => {
    expect(
      signupBody.safeParse({ email: 'person@example.test', password: 'long-enough-1', dateOfBirth: '1995-06-15' }).success,
    ).toBe(true);
  });

  it('rejects a future birth date', () => {
    expect(signupBody.safeParse({ email: 'person@example.test', password: 'long-enough-1', dateOfBirth: `${futureYear}-01-01` }).success).toBe(false);
  });

  it('rejects unexpected fields', () => {
    expect(loginBody.safeParse({ email: 'person@example.test', password: 'long-enough-1', extra: 1 }).success).toBe(false);
  });

  it('requires six code digits', () => {
    expect(resetBody.safeParse({ email: 'person@example.test', code: '12345', newPassword: 'long-enough-1' }).success).toBe(false);
  });

  it('accepts one onboarding selection set', () => {
    expect(onboardingBody.safeParse({ avatarId: 'a1', market: 'NG', categories: ['food', 'drugs'] }).success).toBe(true);
  });

  it('parses a neutral error body', () => {
    expect(errorResponse.safeParse({ code: 'GENERIC', message: 'Something went wrong. Try again.' }).success).toBe(true);
  });
});
