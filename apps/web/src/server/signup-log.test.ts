import { describe, expect, it } from 'vitest';
import { formatApiErrorLog, formatSignupErrorLog, formatSignupStartLog } from './signup-log';

describe('signup-log', () => {
  it('logs only the route name on request start', () => {
    const entry = formatSignupStartLog('/api/auth/signup');
    expect(entry).toEqual({ route: '/api/auth/signup' });
    expect(Object.keys(entry)).toEqual(['route']);
  });

  it('logs route, errorClass, prismaCode and elapsedMs without email, password or body', () => {
    const err = Object.assign(
      new Error('Unique constraint failed for email=secret@example.test password=secret-pass body={"dateOfBirth":"1990-01-01"}'),
      { code: 'P2002' },
    );
    const entry = formatSignupErrorLog('/api/auth/signup', err, 42.6);
    expect(entry).toEqual({
      route: '/api/auth/signup',
      errorClass: 'Error',
      prismaCode: 'P2002',
      elapsedMs: 43,
    });
    const serialized = JSON.stringify(entry);
    expect(serialized).not.toContain('secret@example.test');
    expect(serialized).not.toContain('secret-pass');
    expect(serialized).not.toContain('1990-01-01');
  });

  it('formats apiRoute errors with clean path, method, status and never leaks sensitive fields', () => {
    const err = Object.assign(
      new Error('email=secret@example.test password=secret-pass token=tok123 dateOfBirth=1990-01-01'),
      { code: 'P1001' },
    );
    const entry = formatApiErrorLog('/api/auth/signup?foo=bar', 'POST', 500, err, 125.4);
    expect(entry).toEqual({
      route: '/api/auth/signup',
      method: 'POST',
      status: 500,
      errorClass: 'Error',
      prismaCode: 'P1001',
      elapsedMs: 125,
    });
    const serialized = JSON.stringify(entry);
    expect(serialized).not.toContain('foo=bar');
    expect(serialized).not.toContain('secret@example.test');
    expect(serialized).not.toContain('secret-pass');
    expect(serialized).not.toContain('tok123');
    expect(serialized).not.toContain('1990-01-01');
  });
});
