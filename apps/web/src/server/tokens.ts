import { randomBytes, randomInt } from 'node:crypto';

const base64Url = /^[A-Za-z0-9_-]+$/;

export type SplitToken = { prefix: string; secret: string };

export const createOpaqueToken = (): SplitToken & { value: string } => {
  const prefix = randomBytes(16).toString('base64url');
  const secret = randomBytes(32).toString('base64url');
  return { prefix, secret, value: `${prefix}.${secret}` };
};

export const parseOpaqueToken = (value: string): SplitToken | null => {
  const parts = value.split('.');
  if (parts.length !== 2 || !base64Url.test(parts[0]) || !base64Url.test(parts[1])) return null;
  return { prefix: parts[0], secret: parts[1] };
};

export const createResetCode = (): string => randomInt(0, 1_000_000).toString().padStart(6, '0');
