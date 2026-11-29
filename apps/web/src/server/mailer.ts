import { getMailMode } from './config';

const mailMode = getMailMode();

export type ResetMail = {
  email: string;
  requestId: string;
  code?: string;
};

export interface Mailer {
  sendPasswordResetCode(mail: ResetMail): Promise<void>;
}

export const noopMailer: Mailer = {
  async sendPasswordResetCode() {
    return;
  },
};

const devMailer: Mailer = {
  async sendPasswordResetCode({ code }) {
    if (code === undefined) return;
    console.log(`Password reset code (development only): ${code}`);
  },
};

export const getMailer = (): Mailer => (mailMode === 'dev' ? devMailer : noopMailer);
