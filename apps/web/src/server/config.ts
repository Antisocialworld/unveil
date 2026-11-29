export type MailMode = 'none' | 'dev';

export const getMailMode = (): MailMode => {
  const raw = process.env.MAIL_MODE ?? '';
  if (raw === '' || raw === 'none') return 'none';
  if (raw === 'dev') {
    if (process.env.NODE_ENV !== 'development') {
      throw new Error('MAIL_MODE=dev is only allowed when NODE_ENV=development.');
    }
    return 'dev';
  }
  throw new Error('MAIL_MODE must be none or dev.');
};
