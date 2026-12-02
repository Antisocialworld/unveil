import {
  SIGNUP_CODE_HOURLY_CAP,
  SIGNUP_CODE_LIFETIME_MINUTES,
  SIGNUP_CODE_MAX_ATTEMPTS,
  SIGNUP_RESEND_WAIT_SECONDS,
} from '@unveil/shared';
import { hashSecret, verifySecret } from './passwords';
import { prisma as defaultPrisma } from './prisma';
import { createResetCode } from './tokens';

export const EMAIL_CONFIRM_PURPOSE = 'email_confirm';

export type ConfirmCodeRow = {
  id: string;
  attempts: number;
  codeHash: string;
  createdAt: Date;
  expiresAt: Date;
  usedAt: Date | null;
};

export interface EmailConfirmStore {
  cancelUnused(userId: string, now: Date): Promise<void>;
  createCode(input: { userId: string; codeHash: string; expiresAt: Date; now: Date }): Promise<void>;
  findLatestCode(userId: string): Promise<ConfirmCodeRow | null>;
  countRecentCodes(userId: string, since: Date): Promise<number>;
  verify(codeHash: string, code: string): Promise<boolean>;
  recordFailure(id: string): Promise<number>;
  markUsed(id: string, at: Date): Promise<void>;
  confirmUserAndCloseCodes(userId: string, now: Date): Promise<void>;
}

export const makePrismaEmailConfirmStore = (
  prismaClient = defaultPrisma,
): EmailConfirmStore => ({
  async cancelUnused(userId, now) {
    await prismaClient.passwordReset.updateMany({
      where: { userId, purpose: EMAIL_CONFIRM_PURPOSE, usedAt: null },
      data: { usedAt: now },
    });
  },
  async createCode({ userId, codeHash, expiresAt, now }) {
    await prismaClient.passwordReset.create({
      data: { userId, purpose: EMAIL_CONFIRM_PURPOSE, codeHash, expiresAt, createdAt: now },
    });
  },
  async findLatestCode(userId) {
    return prismaClient.passwordReset.findFirst({
      where: { userId, purpose: EMAIL_CONFIRM_PURPOSE },
      orderBy: { createdAt: 'desc' },
      select: { id: true, attempts: true, codeHash: true, createdAt: true, expiresAt: true, usedAt: true },
    });
  },
  async countRecentCodes(userId, since) {
    return prismaClient.passwordReset.count({
      where: { userId, purpose: EMAIL_CONFIRM_PURPOSE, createdAt: { gte: since } },
    });
  },
  async verify(codeHash, code) {
    return verifySecret(codeHash, code);
  },
  async recordFailure(id) {
    const updated = await prismaClient.passwordReset.update({
      where: { id },
      data: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    return updated.attempts;
  },
  async markUsed(id, at) {
    await prismaClient.passwordReset.update({
      where: { id },
      data: { usedAt: at },
    });
  },
  async confirmUserAndCloseCodes(userId, now) {
    await prismaClient.$transaction([
      prismaClient.user.update({ where: { id: userId }, data: { emailConfirmedAt: now } }),
      prismaClient.passwordReset.updateMany({
        where: { userId, purpose: EMAIL_CONFIRM_PURPOSE, usedAt: null },
        data: { usedAt: now },
      }),
    ]);
  },
});

export const prismaEmailConfirmStore = makePrismaEmailConfirmStore();

export const createAndStoreConfirmationCode = async (
  store: EmailConfirmStore,
  input: { userId: string; now: Date; generateCode?: () => string; hash?: (v: string) => Promise<string> },
): Promise<string> => {
  const code = (input.generateCode ?? createResetCode)();
  const codeHash = await (input.hash ?? hashSecret)(code);
  await store.cancelUnused(input.userId, input.now);
  await store.createCode({
    userId: input.userId,
    codeHash,
    expiresAt: new Date(input.now.getTime() + SIGNUP_CODE_LIFETIME_MINUTES * 60_000),
    now: input.now,
  });
  return code;
};

export type ResendCheckResult =
  | { allowed: true }
  | { allowed: false; reason: 'WAIT' | 'HOURLY_CAP'; retryAfterSeconds?: number };

export const checkResendAllowed = async (
  store: EmailConfirmStore,
  input: { userId: string; now: Date },
): Promise<ResendCheckResult> => {
  const latest = await store.findLatestCode(input.userId);
  if (latest) {
    const elapsedMs = input.now.getTime() - latest.createdAt.getTime();
    const waitMs = SIGNUP_RESEND_WAIT_SECONDS * 1000;
    if (elapsedMs >= 0 && elapsedMs < waitMs) {
      return { allowed: false, reason: 'WAIT', retryAfterSeconds: Math.ceil((waitMs - elapsedMs) / 1000) };
    }
  }
  const oneHourAgo = new Date(input.now.getTime() - 60 * 60_000);
  const recentCount = await store.countRecentCodes(input.userId, oneHourAgo);
  if (recentCount >= SIGNUP_CODE_HOURLY_CAP) {
    return { allowed: false, reason: 'HOURLY_CAP' };
  }
  return { allowed: true };
};

export type ConfirmCodeResult =
  | { status: 'matched'; candidateId: string }
  | { status: 'failed'; reason: 'INVALID' | 'EXPIRED' | 'TOO_MANY_TRIES' };

export const tryConfirmEmailCode = async (
  store: EmailConfirmStore,
  input: { userId: string; code: string; now: Date },
): Promise<ConfirmCodeResult> => {
  const candidate = await store.findLatestCode(input.userId);
  if (!candidate) return { status: 'failed', reason: 'INVALID' };
  if (candidate.attempts >= SIGNUP_CODE_MAX_ATTEMPTS) return { status: 'failed', reason: 'TOO_MANY_TRIES' };
  if (candidate.usedAt !== null) return { status: 'failed', reason: 'INVALID' };
  if (candidate.expiresAt.getTime() <= input.now.getTime()) return { status: 'failed', reason: 'EXPIRED' };

  const matched = await store.verify(candidate.codeHash, input.code);
  if (!matched) {
    const attempts = await store.recordFailure(candidate.id);
    if (attempts >= SIGNUP_CODE_MAX_ATTEMPTS) {
      await store.markUsed(candidate.id, input.now);
      return { status: 'failed', reason: 'TOO_MANY_TRIES' };
    }
    return { status: 'failed', reason: 'INVALID' };
  }
  return { status: 'matched', candidateId: candidate.id };
};
