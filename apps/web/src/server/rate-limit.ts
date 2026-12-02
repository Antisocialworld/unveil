import { ApiFailure, fail } from './http';
import { prisma } from './prisma';

export const RATE_LIMIT_WINDOW_MS = 15 * 60_000;
export const RATE_LIMIT_RETENTION_MS = RATE_LIMIT_WINDOW_MS;

export const MAX_ATTEMPTS = {
  signupIp: 10,
  loginIp: 10,
  forgotIp: 5,
  resetIp: 5,
  resetAccount: 5,
  confirmIp: 10,
  confirmAccount: 5,
  resendIp: 10,
  loginFailures: 5,
  historyIp: 60,
  exportIp: 10,
  historyPrefIp: 30,
  supportIp: 30,
  deleteIp: 5,
  checkIp: 20,
} as const;

export type RateLimitEntry = { key: string; windowStart: Date };

export interface RateLimitStore {
  read(entry: RateLimitEntry): Promise<number>;
  increment(entry: RateLimitEntry): Promise<number>;
  clear(entry: RateLimitEntry): Promise<void>;
}

export const prismaRateLimitStore: RateLimitStore = {
  async read({ key, windowStart }) {
    const row = await prisma.rateLimit.findUnique({
      where: { key_windowStart: { key, windowStart } },
      select: { count: true },
    });
    return row?.count ?? 0;
  },
  async increment({ key, windowStart }) {
    const row = await prisma.rateLimit.upsert({
      where: { key_windowStart: { key, windowStart } },
      create: { key, windowStart, count: 1 },
      update: { count: { increment: 1 } },
      select: { count: true },
    });
    return row.count;
  },
  async clear({ key, windowStart }) {
    await prisma.rateLimit.deleteMany({ where: { key, windowStart } });
  },
};

// Rows older than one window can be removed by a later cleanup job.
export const windowStart = (now: number): Date => new Date(Math.floor(now / RATE_LIMIT_WINDOW_MS) * RATE_LIMIT_WINDOW_MS);

export const entryFor = (key: string, now = Date.now()): RateLimitEntry => ({ key, windowStart: windowStart(now) });

export const rateLimitKeys = {
  signupIp: (ip: string) => `signup:ip:${ip}`,
  loginIp: (ip: string) => `login:ip:${ip}`,
  forgotIp: (ip: string) => `forgot:ip:${ip}`,
  resetIp: (ip: string) => `reset:ip:${ip}`,
  resetAccount: (email: string) => `reset:account:${email}`,
  confirmIp: (ip: string) => `confirm:ip:${ip}`,
  confirmAccount: (email: string) => `confirm:account:${email}`,
  resendIp: (ip: string) => `resend:ip:${ip}`,
  loginFailures: (email: string) => `login:account:${email}`,
  historyIp: (ip: string) => `history:ip:${ip}`,
  exportIp: (ip: string) => `export:ip:${ip}`,
  historyPrefIp: (ip: string) => `history-pref:ip:${ip}`,
  supportIp: (ip: string) => `support:ip:${ip}`,
  deleteIp: (ip: string) => `delete:ip:${ip}`,
  checkIp: (ip: string) => `check:ip:${ip}`,
} as const;

const guarded = async <T>(action: () => Promise<T>): Promise<T> => {
  try {
    return await action();
  } catch (error) {
    if (error instanceof ApiFailure) throw error;
    fail('GENERIC', 500);
  }
};

export const consumeRateLimit = async (
  key: string,
  max: number,
  store: RateLimitStore = prismaRateLimitStore,
  now = Date.now(),
): Promise<boolean> => {
  const count = await guarded(() => store.increment(entryFor(key, now)));
  return count <= max;
};

export const readRateLimit = async (key: string, store: RateLimitStore = prismaRateLimitStore, now = Date.now()): Promise<number> =>
  guarded(() => store.read(entryFor(key, now)));

export const clearRateLimit = async (key: string, store: RateLimitStore = prismaRateLimitStore, now = Date.now()): Promise<void> =>
  guarded(() => store.clear(entryFor(key, now)));
