import type { NextRequest } from 'next/server';
import { fail } from './http';
import { hashSecret, verifySecret } from './passwords';
import { prisma } from './prisma';
import { createOpaqueToken, parseOpaqueToken } from './tokens';

const slidingMs = 7 * 24 * 60 * 60 * 1000;
const absoluteMs = 30 * 24 * 60 * 60 * 1000;

export const createSession = async (userId: string, deviceType: string): Promise<string> => {
  const token = createOpaqueToken();
  const tokenHash = await hashSecret(token.secret);
  await prisma.session.create({
    data: { userId, deviceType, tokenPrefix: token.prefix, tokenHash, expiresAt: new Date(Date.now() + slidingMs) },
  });
  return token.value;
};

export const requireSession = async (request: NextRequest, options?: { skipTouch?: boolean }) => {
  const authorization = request.headers.get('authorization') ?? '';
  const match = /^Bearer (.+)$/i.exec(authorization);
  if (!match) fail('UNAUTHORIZED', 401);
  const token = parseOpaqueToken(match[1]);
  if (!token) fail('UNAUTHORIZED', 401);

  const session = await prisma.session.findUnique({
    where: { tokenPrefix: token.prefix },
    include: { user: true },
  });
  if (!session || session.revokedAt !== null || session.expiresAt.getTime() <= Date.now()) fail('UNAUTHORIZED', 401);
  if (!(await verifySecret(session.tokenHash, token.secret))) fail('UNAUTHORIZED', 401);

  if (!options?.skipTouch) {
    const now = Date.now();
    const expiresAt = new Date(Math.min(now + slidingMs, session.createdAt.getTime() + absoluteMs));
    await prisma.session.update({ where: { id: session.id }, data: { lastUsedAt: new Date(now), expiresAt } });
  }

  return { sessionId: session.id, user: session.user };
};

export const revokeSession = async (sessionId: string): Promise<void> => {
  await prisma.session.update({ where: { id: sessionId }, data: { revokedAt: new Date() } });
};
