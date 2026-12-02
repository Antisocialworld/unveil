import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMailer } from './mailer';

const ENV_KEYS = ['NODE_ENV', 'MAIL_MODE', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'] as const;
const savedEnv = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));

afterEach(() => {
  for (const key of ENV_KEYS) {
    const prev = savedEnv[key];
    if (prev === undefined) delete process.env[key];
    else (process.env as Record<string, string | undefined>)[key] = prev;
  }
  vi.restoreAllMocks();
});

describe('dev mailer code logging guard', () => {
  it('prints only when NODE_ENV is development and no SMTP is configured', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
    process.env.MAIL_MODE = 'dev';
    delete process.env.SMTP_HOST;

    const mailer = getMailer();
    await mailer.sendSignupCode({ email: 'person@example.test', requestId: 'req-1', code: '123456' });
    expect(logSpy).toHaveBeenCalledTimes(1);

    logSpy.mockClear();
    process.env.SMTP_HOST = 'smtp.example.test';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'user';
    process.env.SMTP_PASS = 'pass';
    process.env.MAIL_FROM = 'noreply@example.test';

    await mailer.sendSignupCode({ email: 'person@example.test', requestId: 'req-2', code: '123456' });
    expect(logSpy).not.toHaveBeenCalled();
  });
});
