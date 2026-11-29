import { verifySecret } from './passwords';
import { prisma } from './prisma';

export const MAX_RESET_ATTEMPTS = 5;

export type ResetCandidate = { id: string; attempts: number; codeHash: string };

export interface ResetAttemptStore {
  findCandidate(userId: string, now: Date): Promise<ResetCandidate | null>;
  verify(codeHash: string, code: string): Promise<boolean>;
  recordFailure(id: string): Promise<number>;
  markUsed(id: string, at: Date): Promise<void>;
}

export const prismaResetAttemptStore: ResetAttemptStore = {
  async findCandidate(userId, now) {
    return prisma.passwordReset.findFirst({
      where: { userId, usedAt: null, expiresAt: { gt: now }, attempts: { lt: MAX_RESET_ATTEMPTS } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, attempts: true, codeHash: true },
    });
  },
  async verify(codeHash, code) {
    return verifySecret(codeHash, code);
  },
  async recordFailure(id) {
    const updated = await prisma.passwordReset.update({
      where: { id },
      data: { attempts: { increment: 1 } },
      select: { attempts: true },
    });
    return updated.attempts;
  },
  async markUsed(id, at) {
    await prisma.passwordReset.update({ where: { id }, data: { usedAt: at } });
  },
};

export type ResetDecision = { status: 'matched'; candidate: ResetCandidate } | { status: 'failed' };

export const tryResetCode = async (
  store: ResetAttemptStore,
  input: { userId: string; code: string; now: Date },
): Promise<ResetDecision> => {
  const candidate = await store.findCandidate(input.userId, input.now);
  if (!candidate) return { status: 'failed' };
  if (!(await store.verify(candidate.codeHash, input.code))) {
    const attempts = await store.recordFailure(candidate.id);
    if (attempts >= MAX_RESET_ATTEMPTS) await store.markUsed(candidate.id, input.now);
    return { status: 'failed' };
  }
  return { status: 'matched', candidate };
};
