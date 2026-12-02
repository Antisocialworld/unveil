import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

const securityLogCreateMock = vi.hoisted(() => vi.fn().mockResolvedValue({}));

vi.mock('./prisma', () => ({
  prisma: {
    securityLog: {
      create: securityLogCreateMock,
    },
  },
}));

import { apiRoute, ok } from './http';

describe('apiRoute error handling', () => {
  it('maps a thrown ZodError to INVALID_INPUT with status 400 and logs without body', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const handler = apiRoute('/api/test', z.object({ ok: z.boolean() }), async () => {
      z.object({ password: z.string().min(32) }).parse({ password: 'zz-sentinel-9' });
      return ok({ ok: true });
    });

    const req = new NextRequest('http://localhost/api/test', { method: 'POST' });
    const res = await handler(req);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { code: string };
    expect(body.code).toBe('INVALID_INPUT');
    expect(errorSpy).toHaveBeenCalled();
    expect(securityLogCreateMock).toHaveBeenCalledTimes(1);
    const createCall = securityLogCreateMock.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(createCall.data).not.toHaveProperty('body');
    expect(createCall.data).not.toHaveProperty('email');
    expect(createCall.data).not.toHaveProperty('password');
    expect(createCall.data).not.toHaveProperty('token');
    expect(createCall.data).not.toHaveProperty('code');
    expect(createCall.data).not.toHaveProperty('confirmationCode');
    expect(JSON.stringify(createCall.data)).not.toContain('zz-sentinel-9');
    errorSpy.mockRestore();
  });
});
