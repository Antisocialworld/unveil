import { describe, expect, it } from 'vitest';
import { loginResponse, signupResponse } from '@unveil/shared';
import {
  checkResendAllowed,
  createAndStoreConfirmationCode,
  tryConfirmEmailCode,
  type ConfirmCodeRow,
  type EmailConfirmStore,
} from './email-confirmation';
import { formatApiErrorLog } from './signup-log';
import { createResetCode } from './tokens';

class FakeConfirmStore implements EmailConfirmStore {
  rows: ConfirmCodeRow[] = [];
  confirmed = false;
  private seq = 0;

  async cancelUnused(_userId: string, now: Date): Promise<void> {
    for (const row of this.rows) {
      if (row.usedAt === null) row.usedAt = now;
    }
  }

  async createCode(input: { userId: string; codeHash: string; expiresAt: Date; now: Date }): Promise<void> {
    this.seq += 1;
    this.rows.push({
      id: `code-${this.seq}`,
      attempts: 0,
      codeHash: input.codeHash,
      createdAt: input.now,
      expiresAt: input.expiresAt,
      usedAt: null,
    });
  }

  async findLatestCode(): Promise<ConfirmCodeRow | null> {
    return this.rows.length > 0 ? this.rows[this.rows.length - 1]! : null;
  }

  async countRecentCodes(_userId: string, since: Date): Promise<number> {
    return this.rows.filter((r) => r.createdAt.getTime() >= since.getTime()).length;
  }

  async verify(codeHash: string, code: string): Promise<boolean> {
    return codeHash === `hash:${code}`;
  }

  async recordFailure(id: string): Promise<number> {
    const row = this.rows.find((r) => r.id === id)!;
    row.attempts += 1;
    return row.attempts;
  }

  async markUsed(id: string, at: Date): Promise<void> {
    const row = this.rows.find((r) => r.id === id)!;
    row.usedAt = at;
  }

  async confirmUserAndCloseCodes(_userId: string, now: Date): Promise<void> {
    this.confirmed = true;
    await this.cancelUnused('u1', now);
  }
}

describe('email confirmation flow', () => {
  const t0 = new Date('2026-12-02T10:00:00.000Z');

  it('generates a 6-digit numeric code', () => {
    for (let i = 0; i < 10; i += 1) {
      expect(createResetCode()).toMatch(/^\d{6}$/);
    }
  });

  it('cancels earlier codes when a new code is issued', async () => {
    const store = new FakeConfirmStore();
    await createAndStoreConfirmationCode(store, {
      userId: 'u1',
      now: t0,
      generateCode: () => '111111',
      hash: async (c) => `hash:${c}`,
    });
    await createAndStoreConfirmationCode(store, {
      userId: 'u1',
      now: new Date(t0.getTime() + 65_000),
      generateCode: () => '222222',
      hash: async (c) => `hash:${c}`,
    });

    expect(store.rows[0]?.usedAt).not.toBeNull();
    expect(store.rows[1]?.usedAt).toBeNull();
  });

  it('rejects expired codes after 10 minutes', async () => {
    const store = new FakeConfirmStore();
    await createAndStoreConfirmationCode(store, {
      userId: 'u1',
      now: t0,
      generateCode: () => '123456',
      hash: async (c) => `hash:${c}`,
    });

    const after11m = new Date(t0.getTime() + 11 * 60_000);
    expect(await tryConfirmEmailCode(store, { userId: 'u1', code: '123456', now: after11m })).toEqual({
      status: 'failed',
      reason: 'EXPIRED',
    });
  });

  it('kills the code after 5 wrong attempts and enforces single-use', async () => {
    const store = new FakeConfirmStore();
    await createAndStoreConfirmationCode(store, {
      userId: 'u1',
      now: t0,
      generateCode: () => '123456',
      hash: async (c) => `hash:${c}`,
    });

    for (let i = 0; i < 4; i += 1) {
      expect(await tryConfirmEmailCode(store, { userId: 'u1', code: '000000', now: t0 })).toEqual({
        status: 'failed',
        reason: 'INVALID',
      });
    }
    expect(await tryConfirmEmailCode(store, { userId: 'u1', code: '000000', now: t0 })).toEqual({
      status: 'failed',
      reason: 'TOO_MANY_TRIES',
    });
    expect(await tryConfirmEmailCode(store, { userId: 'u1', code: '123456', now: t0 })).toEqual({
      status: 'failed',
      reason: 'TOO_MANY_TRIES',
    });

    const store2 = new FakeConfirmStore();
    await createAndStoreConfirmationCode(store2, {
      userId: 'u1',
      now: t0,
      generateCode: () => '654321',
      hash: async (c) => `hash:${c}`,
    });
    expect(await tryConfirmEmailCode(store2, { userId: 'u1', code: '654321', now: t0 })).toEqual({
      status: 'matched',
      candidateId: 'code-1',
    });
    await store2.confirmUserAndCloseCodes('u1', t0);
    expect(await tryConfirmEmailCode(store2, { userId: 'u1', code: '654321', now: t0 })).toEqual({
      status: 'failed',
      reason: 'INVALID',
    });
  });

  it('enforces 60-second resend wait and 5/hour cap', async () => {
    const store = new FakeConfirmStore();
    for (let i = 0; i < 5; i += 1) {
      const at = new Date(t0.getTime() + i * 61_000);
      expect(await checkResendAllowed(store, { userId: 'u1', now: at })).toEqual({ allowed: true });
      await createAndStoreConfirmationCode(store, {
        userId: 'u1',
        now: at,
        generateCode: () => '123456',
        hash: async (c) => `hash:${c}`,
      });
      if (i === 0) {
        const tooSoon = new Date(at.getTime() + 10_000);
        const blocked = await checkResendAllowed(store, { userId: 'u1', now: tooSoon });
        expect(blocked.allowed).toBe(false);
        if (!blocked.allowed) expect(blocked.reason).toBe('WAIT');
      }
    }

    const afterCap = new Date(t0.getTime() + 5 * 61_000);
    expect(await checkResendAllowed(store, { userId: 'u1', now: afterCap })).toEqual({
      allowed: false,
      reason: 'HOURLY_CAP',
    });
  });

  it('keeps signup and unconfirmed login responses free of tokens and logs free of codes', () => {
    const s = signupResponse.parse({ needsConfirmation: true });
    expect((s as Record<string, unknown>).token).toBeUndefined();

    const l = loginResponse.parse({ needsConfirmation: true });
    expect((l as Record<string, unknown>).token).toBeUndefined();

    const errLog = formatApiErrorLog('/api/auth/confirm-email', 'POST', 400, new Error('code=987654'), 12);
    expect(JSON.stringify(errLog)).not.toContain('987654');
  });
});
