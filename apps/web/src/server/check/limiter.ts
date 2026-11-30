import { RATE_LIMIT_WINDOW_MS, consumeRateLimit, readRateLimit } from '../rate-limit';
import type { RateLimitStore } from '../rate-limit';

export const OFF_GLOBAL_LIMIT_PER_MINUTE = 15;

export const consumeGlobalMinuteLimit = async (
  key: string,
  max: number,
  now = new Date(),
  store?: RateLimitStore,
): Promise<boolean> => {
  const windowStart = new Date(Math.floor(now.getTime() / 60_000) * 60_000);
  const entry = { key, windowStart };
  const current = await readRateLimit(entry.key, store).catch(() => max);
  if (current >= max) return false;
  await consumeRateLimit(entry.key, max, store).catch(() => {
    throw new Error('rate-limit');
  });
  return true;
};

export const offGlobalEntry = (now = new Date()) => ({ key: 'off:global:products', windowStart: new Date(Math.floor(now.getTime() / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS) });

export const sourceRateLimitKey = (sourceId: string): string => `check:source:${sourceId}`;

// Low per-source ceiling. Over the limit the source fails closed to Could not check.
export const consumeSourceLimit = async (
  sourceId: string,
  max: number,
  now = new Date(),
  store?: RateLimitStore,
): Promise<boolean> => {
  if (max <= 0) return false;
  return consumeRateLimit(sourceRateLimitKey(sourceId), max, store, now.getTime());
};