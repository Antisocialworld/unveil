import nodemailer from 'nodemailer';
import { CONFIRMATION_CODE_LIFETIME_MINUTES, COPY, formatCopy } from '@unveil/shared';
import { getMailMode, getSmtpConfig } from './config';

export type ResetMail = {
  email: string;
  requestId: string;
  code?: string;
};

export interface Mailer {
  sendPasswordResetCode(mail: ResetMail): Promise<void>;
  sendSignupCode?(mail: ResetMail): Promise<void>;
}

export const noopMailer: Mailer = {
  async sendPasswordResetCode() {
    return;
  },
};

const devMailer: Mailer = {
  async sendPasswordResetCode({ code }) {
    if (code === undefined) return;
    console.log(`Confirmation code (development only): ${code}`);
  },
};

let cachedMailer: Mailer | undefined;

const smtpMailer = (): Mailer => {
  const config = getSmtpConfig();
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    requireTLS: config.port !== 465,
    auth: { user: config.user, pass: config.pass },
  });
  return {
    async sendPasswordResetCode({ email, code }) {
      if (code === undefined) return;
      await transport.sendMail({
        from: config.from,
        to: email,
        subject: COPY.confirmationCodeSubject,
        text: formatCopy(COPY.confirmationCodeBody, {
          code,
          minutes: String(CONFIRMATION_CODE_LIFETIME_MINUTES),
        }),
      });
    },
  };
};

export const getMailer = (): Mailer => {
  if (cachedMailer) return cachedMailer;
  const mode = getMailMode();
  cachedMailer = mode === 'dev' ? devMailer : mode === 'smtp' ? smtpMailer() : noopMailer;
  return cachedMailer;
};
