import appName from './name.json';

const readEnv = (key: string): string | undefined => {
  const raw = process.env[key];
  return raw === undefined || raw.trim() === '' ? undefined : raw.trim();
};

export const APP_NAME: string = appName.name;
export const TAGLINE = 'Scan it. See the record.';

export const getMinAge = (): number => {
  const raw = readEnv('MIN_AGE');
  if (raw === undefined) throw new Error('MIN_AGE is not set in the server environment. No default is assumed.');
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > 120) throw new Error('MIN_AGE must be a whole number from 0 to 120.');
  return value;
};

export const getSupportEmail = (): string | undefined => readEnv('SUPPORT_EMAIL');
