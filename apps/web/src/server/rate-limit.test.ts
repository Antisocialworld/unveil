import { describe, expect, it } from 'vitest';
import { ApiFailure } from './http';
import {
  MAX_ATTEMPTS,
  RATE_LIMIT_WINDOW_MS,
  clearRateLimit,
  consumeRateLimit,
  entryFor,
  readRateLimit,
  windowStart,
  type RateLimitEntry,
  type RateLimitStore,
} from './rate-limit';

class FakeStore implements RateLimitStore {
  readonly counts = new Map<string, number>();

  private id(entry: RateLimitEntry): string {
    return `${entry.key}|${entry.windowStart.toISOString()}`;
  }

  async read(entry: RateLimitEntry): Promise<number> {
    return this.counts.get(this.id(entry)) ?? 0;
  }

  async increment(entry: RateLimitEntry): Promise<number> {
    const id = this.id(entry);
    const count = (this.counts.get(id) ?? 0) + 1;
    this.counts.set(id, count);
    return count;
  }

  async clear(entry: RateLimitEntry): Promise<void> {
    this.counts.delete(this.id(entry));
  }
}

class BrokenStore extends FakeStore {
  override async increment(): Promise<number> {
    throw new Error('store down');
  }

  override async read(): Promise<number> {
    throw new Error('store down');
  }
}

describe('database rate limits', () => {
  it('allows up to the limit and blocks the next request in the same window', async () => {
    const store = new FakeStore();
    const results: boolean[] = [];
    for (let attempt = 0; attempt < MAX_ATTEMPTS.loginIp + 1; attempt += 1) {
      results.push(await consumeRateLimit('login:ip:192.0.2.0', MAX_ATTEMPTS.loginIp, store, 0));
    }
    expect(results.filter(Boolean)).toHaveLength(MAX_ATTEMPTS.loginIp);
    expect(results[results.length - 1]).toBe(false);
  });

  it('uses fixed windows and resets at the next boundary', async () => {
    const store = new FakeStore();
    expect(windowStart(RATE_LIMIT_WINDOW_MS - 1).getTime()).toBe(0);
    expect(windowStart(RATE_LIMIT_WINDOW_MS).getTime()).toBe(RATE_LIMIT_WINDOW_MS);
    expect(await consumeRateLimit('signup:ip:192.0.2.0', 1, store, 0)).toBe(true);
    expect(await consumeRateLimit('signup:ip:192.0.2.0', 1, store, RATE_LIMIT_WINDOW_MS - 1)).toBe(false);
    expect(await consumeRateLimit('signup:ip:192.0.2.0', 1, store, RATE_LIMIT_WINDOW_MS)).toBe(true);
  });

  it('keeps separate keys for separate routes', async () => {
    const store = new FakeStore();
    await consumeRateLimit('login:ip:192.0.2.0', 1, store, 0);
    expect(await consumeRateLimit('signup:ip:192.0.2.0', 1, store, 0)).toBe(true);
    expect(await consumeRateLimit('login:account:person@example.test', 1, store, 0)).toBe(true);
  });

  it('reads and clears failed log-in counts', async () => {
    const store = new FakeStore();
    const key = 'login:account:person@example.test';
    for (let failure = 0; failure < MAX_ATTEMPTS.loginFailures; failure += 1) {
      await consumeRateLimit(key, MAX_ATTEMPTS.loginFailures, store, 0);
    }
    expect(await readRateLimit(key, store, 0)).toBe(MAX_ATTEMPTS.loginFailures);
    await clearRateLimit(key, store, 0);
    expect(await readRateLimit(key, store, 0)).toBe(0);
  });

  it('fails closed when the store is unavailable', async () => {
    const store = new BrokenStore();
    await expect(consumeRateLimit('login:ip:192.0.2.0', 1, store, 0)).rejects.toBeInstanceOf(ApiFailure);
    await expect(readRateLimit('login:account:person@example.test', store, 0)).rejects.toBeInstanceOf(ApiFailure);
    expect(entryFor('reset:ip:192.0.2.0', 0).windowStart.toISOString()).toBe('1970-01-01T00:00:00.000Z');
  });
});
