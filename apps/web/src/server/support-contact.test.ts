import { afterEach, describe, expect, it } from 'vitest';
import { readSupportContact } from './support-contact';

const originalSupportEmail = process.env.SUPPORT_EMAIL;

afterEach(() => {
  if (originalSupportEmail === undefined) delete process.env.SUPPORT_EMAIL;
  else process.env.SUPPORT_EMAIL = originalSupportEmail;
});

describe('readSupportContact', () => {
  it('returns null when SUPPORT_EMAIL is not set or blank', () => {
    delete process.env.SUPPORT_EMAIL;
    expect(readSupportContact()).toEqual({ supportEmail: null });

    process.env.SUPPORT_EMAIL = '   ';
    expect(readSupportContact()).toEqual({ supportEmail: null });
  });

  it('returns the trimmed SUPPORT_EMAIL when set', () => {
    process.env.SUPPORT_EMAIL = ' support@example.test ';
    expect(readSupportContact()).toEqual({ supportEmail: 'support@example.test' });
  });
});
