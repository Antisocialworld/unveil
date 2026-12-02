import { z } from 'zod';
import {
  ERROR_MESSAGES,
  checkBody,
  checkResponse,
  confirmEmailBody,
  confirmEmailResponse,
  deleteAccountBody,
  errorResponse,
  forgotBody,
  historyCreateBody,
  historyItem,
  historyListResponse,
  historyPreferenceBody,
  historyPreferenceResponse,
  loginBody,
  loginResponse,
  logoutBody,
  meExportResponse,
  meResponse,
  messageResponse,
  onboardingBody,
  onboardingResponse,
  resendCodeBody,
  resetBody,
  signupBody,
  signupResponse,
  supportContactResponse,
  type ApiErrorCode,
  type CheckBody,
  type ConfirmEmailBody,
  type DeleteAccountBody,
  type HistoryCreateBody,
  type LoginBody,
  type OnboardingInput,
  type ResendCodeBody,
  type ResetBody,
  type SignupBody,
} from '@unveil/shared';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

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

const REQUEST_TIMEOUT_MS = 15_000;

const request = async <S extends z.ZodTypeAny>(path: string, schema: S, options: RequestOptions): Promise<z.output<S>> => {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${baseUrl()}${path}`, {
      method: options.method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }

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

const parseBody = <S extends z.ZodTypeAny>(schema: S, body: unknown): z.output<S> => {
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiRequestError('INVALID_INPUT', 400);
  return parsed.data;
};

export const api = {
  signup: (body: SignupBody) => request('/api/auth/signup', signupResponse, { method: 'POST', body: parseBody(signupBody, body) }),
  confirmEmail: (body: ConfirmEmailBody) =>
    request('/api/auth/confirm-email', confirmEmailResponse, { method: 'POST', body: parseBody(confirmEmailBody, body) }),
  resendCode: (body: ResendCodeBody) =>
    request('/api/auth/resend-code', messageResponse, { method: 'POST', body: parseBody(resendCodeBody, body) }),
  login: (body: LoginBody) => request('/api/auth/login', loginResponse, { method: 'POST', body: parseBody(loginBody, body) }),
  forgot: (body: { email: string }) => request('/api/auth/forgot', messageResponse, { method: 'POST', body: parseBody(forgotBody, body) }),
  reset: (body: ResetBody) => request('/api/auth/reset', messageResponse, { method: 'POST', body: parseBody(resetBody, body) }),
  logout: (token: string) => request('/api/auth/logout', messageResponse, { method: 'POST', token, body: parseBody(logoutBody, {}) }),
  getMe: (token: string) => request('/api/me', meResponse, { method: 'GET', token }),
  getSupportContact: () => request('/api/support', supportContactResponse, { method: 'GET' }),
  exportMyData: (token: string) => request('/api/me/export', meExportResponse, { method: 'GET', token }),
  getHistoryPreference: (token: string) =>
    request('/api/me/history-preference', historyPreferenceResponse, { method: 'GET', token }),
  setHistoryPreference: (token: string, body: { saveHistory: boolean }) =>
    request('/api/me/history-preference', historyPreferenceResponse, {
      method: 'PATCH',
      token,
      body: parseBody(historyPreferenceBody, body),
    }),
  deleteAccount: (token: string, body: DeleteAccountBody) =>
    request('/api/me', messageResponse, { method: 'DELETE', token, body: parseBody(deleteAccountBody, body) }),
  onboarding: (token: string, body: OnboardingInput) =>
    request('/api/onboarding', onboardingResponse, { method: 'POST', token, body: parseBody(onboardingBody, body) }),
  getHistory: (token: string) => request('/api/history', historyListResponse, { method: 'GET', token }),
  saveHistory: (token: string, body: HistoryCreateBody) =>
    request('/api/history', historyItem, { method: 'POST', token, body: parseBody(historyCreateBody, body) }),
  clearHistory: (token: string) => request('/api/history', messageResponse, { method: 'DELETE', token }),
  check: (token: string, body: CheckBody) => request('/api/check', checkResponse, { method: 'POST', token, body: parseBody(checkBody, body) }),
};
