import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { z, ZodError } from 'zod';
import { ERROR_MESSAGES, RETENTION_MONTHS, SECURITY_LOG_RETENTION_DAYS, apiError, type ApiErrorCode } from '@unveil/shared';
import { deviceTypeFromUserAgent, shortenIp } from './ip';
import { prisma } from './prisma';
import { formatApiErrorLog } from './signup-log';

const MAX_BODY_CHARS = 4096;

const addCalendarMonths = (date: Date, months: number): Date => {
  const out = new Date(date.getTime());
  const day = out.getUTCDate();
  out.setUTCDate(1);
  out.setUTCMonth(out.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(out.getUTCFullYear(), out.getUTCMonth() + 1, 0)).getUTCDate();
  out.setUTCDate(Math.min(day, lastDay));
  return out;
};

export const retentionCutoff = (now = new Date(), months = RETENTION_MONTHS): Date => addCalendarMonths(now, -months);
export const addRetentionMonths = (now = new Date(), months = RETENTION_MONTHS): Date => addCalendarMonths(now, months);
export const addRetentionDays = (now = new Date(), days: number): Date => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
export const retentionDaysCutoff = (now = new Date(), days: number): Date => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

const securityHeaders: Record<string, string> = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

export type ApiContext = {
  request: NextRequest;
  requestId: string;
  shortenedIp: string;
  deviceType: string;
};

export type ApiSuccess<T> = { status: number; body: T };

export class ApiFailure extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly status: number,
  ) {
    super(ERROR_MESSAGES[code]);
  }
}

export const fail: (code: ApiErrorCode, status?: number) => never = (code, status = 400) => {
  throw new ApiFailure(code, status);
};

export const ok = <T>(body: T, status = 200): ApiSuccess<T> => ({ status, body });

export const parseJsonBody = async <T>(request: NextRequest, schema: z.ZodType<T>): Promise<T> => {
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) fail('INVALID_INPUT');
  let value: unknown = {};
  if (raw.trim() !== '') {
    try {
      value = JSON.parse(raw);
    } catch {
      fail('INVALID_INPUT');
    }
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success) fail('INVALID_INPUT');
  return parsed.data;
};

const logSecurity = async (input: {
  route: string;
  requestId: string;
  shortenedIp: string;
  method: string;
  status: number;
  deviceType: string;
}): Promise<void> => {
  try {
    const createdAt = new Date();
    await prisma.securityLog.create({
      data: {
        route: input.route,
        requestId: input.requestId,
        shortenedIp: input.shortenedIp,
        method: input.method,
        status: input.status,
        deviceType: input.deviceType,
        createdAt,
        expiresAt: addRetentionDays(createdAt, SECURITY_LOG_RETENTION_DAYS),
      },
    });
  } catch {
    return;
  }
};

export const apiRoute = <S extends z.ZodTypeAny>(
  route: string,
  responseSchema: S,
  handler: (context: ApiContext) => Promise<ApiSuccess<z.output<S>>>,
) => {
  return async (request: NextRequest): Promise<NextResponse> => {
    const context: ApiContext = {
      request,
      requestId: randomUUID(),
      shortenedIp: shortenIp(request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip')), // string-lint-ignore
      deviceType: deviceTypeFromUserAgent(request.headers.get('user-agent')),
    };
    const headers = { ...securityHeaders, 'X-Request-Id': context.requestId };
    const startedAt = Date.now();
    let status = 200;

    try {
      const result = await handler(context);
      const parsed = responseSchema.safeParse(result.body);
      if (!parsed.success) fail('GENERIC', 500);
      status = result.status;
      return NextResponse.json(parsed.data, { status, headers });
    } catch (error) {
      const isZod = error instanceof ZodError;
      const code: ApiErrorCode = error instanceof ApiFailure ? error.code : isZod ? 'INVALID_INPUT' : 'GENERIC';
      status = error instanceof ApiFailure ? error.status : isZod ? 400 : 500;
      console.error('api_error', formatApiErrorLog(route, request.method, status, error, Date.now() - startedAt));
      return NextResponse.json(apiError(code), { status, headers });
    } finally {
      await logSecurity({
        route,
        requestId: context.requestId,
        shortenedIp: context.shortenedIp,
        method: request.method,
        status,
        deviceType: context.deviceType,
      });
    }
  };
};
