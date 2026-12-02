export type MailMode = 'none' | 'dev' | 'smtp';

type SmtpConfig = {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
};

const readRequired = (name: string): string => {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') throw new Error(`Missing required mail setting: ${name}`);
  return raw.trim();
};

export const getMailMode = (): MailMode => {
  const raw = (process.env.MAIL_MODE ?? '').trim();
  if (raw === '' || raw === 'none') return 'none';
  if (raw === 'dev') {
    if (process.env.NODE_ENV !== 'development') {
      throw new Error('MAIL_MODE=dev is only allowed when NODE_ENV=development.');
    }
    return 'dev';
  }
  if (raw === 'smtp') return 'smtp';
  throw new Error('MAIL_MODE must be dev, none or smtp.');
};

let cachedSmtpConfig: SmtpConfig | undefined;

export const hasSmtpConfigured = (): boolean =>
  ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'].every(
    (name) => (process.env[name] ?? '').trim() !== '',
  );

export const getSmtpConfig = (): SmtpConfig => {
  if (cachedSmtpConfig) return cachedSmtpConfig;
  const host = readRequired('SMTP_HOST');
  const portRaw = readRequired('SMTP_PORT');
  const user = readRequired('SMTP_USER');
  const pass = readRequired('SMTP_PASS');
  const from = readRequired('MAIL_FROM');
  const port = Number(portRaw);
  if (!Number.isInteger(port) || port <= 0) throw new Error('Missing required mail setting: SMTP_PORT');
  cachedSmtpConfig = { host, port, user, pass, from };
  return cachedSmtpConfig;
};
