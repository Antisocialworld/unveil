import { ERROR_MESSAGES } from '@unveil/shared';
import { ApiRequestError } from './client';

export const errorMessage = (error: unknown): string =>
  error instanceof ApiRequestError ? ERROR_MESSAGES[error.code] : ERROR_MESSAGES.GENERIC;
