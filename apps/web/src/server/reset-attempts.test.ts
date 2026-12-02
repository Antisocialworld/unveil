import { describe, expect, it } from 'vitest';
import {
  MAX_RESET_ATTEMPTS,
  tryResetCode,
  type ResetAttemptStore,
  type ResetCandidate,
} from './reset-attempts';

class FakeResetStore implements ResetAttemptStore {
  attempts = 0;
  used = false;
  readonly candidate: ResetCandidate = { id: 'reset-1', attempts: 0, codeHash: 'stored' };

  async findCandidate(userId: string, now: Date): Promise<ResetCandidate | null> {
    void userId;
    void now;
    if (this.used || this.attempts >= MAX_RESET_ATTEMPTS) return null;
    return { ...this.candidate, attempts: this.attempts };
  }

  async verify(_codeHash: string, code: string): Promise<boolean> {
    return code === '123456';
  }

  async recordFailure(): Promise<number> {
    this.attempts += 1;
    return this.attempts;
  }

  async markUsed(): Promise<void> {
    this.used = true;
  }
}

const now = new Date('2026-01-01T00:00:00.000Z');

describe('reset code attempts', () => {
  it('counts only the record being tried and marks it used on the fifth wrong code', async () => {
    const store = new FakeResetStore();
    for (let attempt = 0; attempt < MAX_RESET_ATTEMPTS; attempt += 1) {
      const decision = await tryResetCode(store, { userId: 'user-1', code: '000000', now });
      expect(decision.status).toBe('failed');
    }
    expect(store.attempts).toBe(MAX_RESET_ATTEMPTS);
    expect(store.used).toBe(true);
    expect(await store.findCandidate('user-1', now)).toBeNull();
  });

  it('accepts a correct code on that record', async () => {
    const store = new FakeResetStore();
    const decision = await tryResetCode(store, { userId: 'user-1', code: '123456', now });
    expect(decision).toEqual({ status: 'matched', candidate: { ...store.candidate, attempts: 0 } });
    expect(store.attempts).toBe(0);
  });

  it('fails when no usable record exists', async () => {
    const store = new FakeResetStore();
    store.used = true;
    expect(await tryResetCode(store, { userId: 'user-1', code: '123456', now })).toEqual({ status: 'failed' });
  });
});
