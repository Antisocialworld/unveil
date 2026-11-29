import { Prisma, PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as typeof globalThis & { unveilPrisma?: PrismaClient };

export const prisma = globalForPrisma.unveilPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.unveilPrisma = prisma;

export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
