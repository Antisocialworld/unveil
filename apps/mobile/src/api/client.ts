import { z } from 'zod';
import {
  ERROR_MESSAGES,
  errorResponse,
  loginResponse,
  loginBody,
  logoutBody,
  meResponse,
  messageResponse,
  onboardingBody,
  onboardingResponse,
  resetBody,
  signupBody,
  signupResponse,
  forgotBody,
  type ApiErrorCode,
  type LoginBody,
  type OnboardingInput,
  type ResetBody,
  type SignupBody,
} from '@unveil/shared';

type Method = 'GET' | 'POST';

type RequestOptions = {
  method: Method;
  token?: string;
  body?: unknown;
};

export class ApiRequestError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly status: number,
  ) {
    super(ERROR_MESSAGES[code]);
  }
}

const baseUrl = (): string => {
  const raw = process.env.EXPO_PUBLIC_API_URL;
  if (!raw || raw.trim() === '') throw new ApiRequestError('GENERIC', 0);
  return raw.trim().replace(/\/+$/, '');
};

const request = async <S extends z.ZodTypeAny>(path: string, schema: S, options: RequestOptions): Promise<z.output<S>> => {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const response = await fetch(`${baseUrl()}${path}`, {
    method: options.method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiRequestError('GENERIC', response.status);
  }

  if (!response.ok) {
    const parsed = errorResponse.safeParse(payload);
    throw new ApiRequestError(parsed.success ? parsed.data.code : 'GENERIC', response.status);
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new ApiRequestError('GENERIC', response.status);
  return parsed.data;
};

export const api = {
  signup: (body: SignupBody) => request('/api/auth/signup', signupResponse, { method: 'POST', body: signupBody.parse(body) }),
  login: (body: LoginBody) => request('/api/auth/login', loginResponse, { method: 'POST', body: loginBody.parse(body) }),
  forgot: (body: { email: string }) => request('/api/auth/forgot', messageResponse, { method: 'POST', body: forgotBody.parse(body) }),
  reset: (body: ResetBody) => request('/api/auth/reset', messageResponse, { method: 'POST', body: resetBody.parse(body) }),
  logout: (token: string) => request('/api/auth/logout', messageResponse, { method: 'POST', token, body: logoutBody.parse({}) }),
  getMe: (token: string) => request('/api/me', meResponse, { method: 'GET', token }),
  onboarding: (token: string, body: OnboardingInput) =>
    request('/api/onboarding', onboardingResponse, { method: 'POST', token, body: onboardingBody.parse(body) }),
};
