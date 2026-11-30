import { RETENTION_MONTHS } from '@unveil/shared';
import { addRetentionMonths } from './http';
import { prisma as defaultPrisma } from './prisma';
import { rateLimitKeys } from './rate-limit';

export type DeleteAccountInput = {
  userId: string;
  email: string;
  now?: Date;
  prismaClient?: typeof defaultPrisma;
};

export const deleteAccountForUser = async ({ userId, email, now = new Date(), prismaClient = defaultPrisma }: DeleteAccountInput): Promise<void> => {
  const db = prismaClient as any;
  const normalizedEmail = email.toLowerCase();
  await db.$transaction(async (tx: any) => {
    // SecurityLog holds no email/free-text identifier fields; keep opaque fields and shortened IP as recorded.
    await tx.rateLimit.deleteMany({
      where: { key: { in: [rateLimitKeys.resetAccount(normalizedEmail), rateLimitKeys.loginFailures(normalizedEmail)] } },
    });
    await tx.deletedAccount.create({
      data: {
        formerUserId: userId,
        deletedAt: now,
        purgeAfter: addRetentionMonths(now, RETENTION_MONTHS),
      },
    });
    await tx.user.delete({ where: { id: userId } });
  });
};
