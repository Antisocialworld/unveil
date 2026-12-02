import { describe, expect, it } from 'vitest';
import { validateLoginInput, validateResetInput, validateSignupInput } from './auth-validation';
import { COPY } from './copy';

const NOW = new Date('2026-12-02T12:00:00.000Z');

describe('validateLoginInput', () => {
  it('returns an error when email or password is empty', () => {
    expect(validateLoginInput({ email: '', password: 'long-enough-1' })).toBe(COPY.authEmailPasswordRequired);
    expect(validateLoginInput({ email: 'person@example.test', password: '   ' })).toBe(COPY.authEmailPasswordRequired);
  });

  it('returns null when email and password are present', () => {
    expect(validateLoginInput({ email: 'person@example.test', password: 'long-enough-1' })).toBeNull();
  });
});

describe('validateSignupInput', () => {
  const valid = {
    email: 'person@example.test',
    password: 'long-enough-1',
    day: '15',
    month: '6',
    year: '1995',
    agreedPrivacy: true,
  };

  it('returns an error when email or password is empty', () => {
    expect(validateSignupInput({ ...valid, email: '' }, NOW)).toEqual({ error: COPY.authEmailPasswordRequired });
    expect(validateSignupInput({ ...valid, password: '' }, NOW)).toEqual({ error: COPY.authEmailPasswordRequired });
  });

  it('enforces password min 8, max 128, and differs from email after trimming', () => {
    expect(validateSignupInput({ ...valid, password: '  1234567  ' }, NOW)).toEqual({ error: COPY.passwordTooShort });
    expect(validateSignupInput({ ...valid, password: '12345678' }, NOW)).toEqual({ birthDate: '1995-06-15' });
    expect(validateSignupInput({ ...valid, password: 'a'.repeat(129) }, NOW)).toEqual({ error: COPY.passwordTooLong });
    expect(validateSignupInput({ ...valid, email: 'Person@Example.Test', password: 'person@example.test' }, NOW)).toEqual({
      error: COPY.passwordEqualsEmail,
    });
  });

  it('returns an error when date of birth is incomplete, invalid, or in the future', () => {
    expect(validateSignupInput({ ...valid, year: '95' }, NOW)).toEqual({ error: COPY.authDateOfBirthInvalid });
    expect(validateSignupInput({ ...valid, day: '31', month: '2' }, NOW)).toEqual({ error: COPY.authDateOfBirthInvalid });
    expect(validateSignupInput({ ...valid, year: '2030' }, NOW)).toEqual({ error: COPY.authDateOfBirthInvalid });
  });

  it('returns an error when consent is not ticked', () => {
    expect(validateSignupInput({ ...valid, agreedPrivacy: false }, NOW)).toEqual({ error: COPY.privacyConsentRequired });
  });

  it('returns the padded ISO birthDate when all fields are valid', () => {
    expect(validateSignupInput(valid, NOW)).toEqual({ birthDate: '1995-06-15' });
  });
});

describe('validateResetInput', () => {
  it('enforces password min 8, max 128, and differs from email after trimming', () => {
    expect(validateResetInput({ email: 'person@example.test', code: '123456', newPassword: '  1234567  ' })).toBe(
      COPY.passwordTooShort,
    );
    expect(validateResetInput({ email: 'person@example.test', code: '123456', newPassword: 'a'.repeat(129) })).toBe(
      COPY.passwordTooLong,
    );
    expect(
      validateResetInput({ email: 'Person@Example.Test', code: '123456', newPassword: 'person@example.test' }),
    ).toBe(COPY.passwordEqualsEmail);
    expect(validateResetInput({ email: 'person@example.test', code: '123456', newPassword: '12345678' })).toBeNull();
  });
});
