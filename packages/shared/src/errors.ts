import { COPY } from './copy';

export const ERROR_CODES = [
  'GENERIC',
  'INVALID_INPUT',
  'EMAIL_IN_USE',
  'CREDENTIALS',
  'RATE_LIMITED',
  'AGE_NOT_MET',
  'UNAUTHORIZED',
  'RESET_FAILED',
  'HISTORY_FAILED',
  'DELETE_FAILED',
] as const;

export type ApiErrorCode = (typeof ERROR_CODES)[number];

export const ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  GENERIC: 'Something went wrong. Try again.',
  INVALID_INPUT: 'Check the details you entered and try again.',
  EMAIL_IN_USE: 'An account with this email may already exist. Try logging in or resetting your password.',
  CREDENTIALS: 'The email or password did not match. Check them and try again.',
  RATE_LIMITED: 'Too many tries. Wait a few minutes and try again.',
  AGE_NOT_MET: 'You cannot create an account with these details.',
  UNAUTHORIZED: 'Log in to continue.',
  RESET_FAILED: 'The code did not match or has expired. Try again.',
  HISTORY_FAILED: 'Could not update recent checks. Try again.',
  DELETE_FAILED: 'Could not delete the account. Try again.',
};

export const RESET_SENT_MESSAGE = COPY.codeSent;

export type ApiError = { code: ApiErrorCode; message: string };

export const apiError = (code: ApiErrorCode): ApiError => ({ code, message: ERROR_MESSAGES[code] });
