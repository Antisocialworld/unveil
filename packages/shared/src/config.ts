import appName from './name.json';

const readEnv = (key: string): string | undefined => {
  const raw = process.env[key];
  return raw === undefined || raw.trim() === '' ? undefined : raw.trim();
};

export const APP_NAME: string = appName.name;
export const TAGLINE = 'Scan it. See the record.';

// Owner decision; lawyer to confirm.
export const RETENTION_MONTHS = 12; // Check history and deleted-account tombstones.
export const RETENTION_HISTORY_DAYS = 90;
export const SECURITY_LOG_RETENTION_DAYS = 90;
export const PACK_DATA_RETENTION_DAYS = 30;

export const CONFIRMATION_CODE_LIFETIME_MINUTES = 10;
export const SIGNUP_CODE_LENGTH = 6;
export const SIGNUP_CODE_LIFETIME_MINUTES = 10;
export const SIGNUP_CODE_MAX_ATTEMPTS = 5;
export const SIGNUP_RESEND_WAIT_SECONDS = 60;
export const SIGNUP_CODE_HOURLY_CAP = 5;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

// Owner must amend PRD A4 first.
export const NAME_HINT_ENABLED = false;

export const CHECK_REASON_CODES = [
  'NOT_IDENTIFIED',
  'OUT_OF_SCOPE',
  'LINK_ONLY',
  'SOURCE_DOWN',
  'OFFLINE',
  'DETAILS_MISSING',
  'MANY_MATCHES',
] as const;
export type CheckReasonCode = (typeof CHECK_REASON_CODES)[number];

export const getMinAge = (): number => {
  const raw = readEnv('MIN_AGE');
  if (raw === undefined) throw new Error('MIN_AGE is not set in the server environment. No default is assumed.');
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > 120) throw new Error('MIN_AGE must be a whole number from 0 to 120.');
  return value;
};

export const getSupportEmail = (): string | undefined => readEnv('SUPPORT_EMAIL');
