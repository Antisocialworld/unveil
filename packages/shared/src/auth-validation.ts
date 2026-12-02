import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from './config';
import { COPY } from './copy';

export type LoginValidationInput = {
  email: string;
  password: string;
};

export type SignupValidationInput = LoginValidationInput & {
  day: string;
  month: string;
  year: string;
  agreedPrivacy: boolean;
};

export const parseBirthDate = (
  day: string,
  month: string,
  year: string,
  now = new Date(),
): string | null => {
  const d = day.trim();
  const m = month.trim();
  const y = year.trim();
  if (!/^\d{4}$/.test(y) || !/^\d{1,2}$/.test(m) || !/^\d{1,2}$/.test(d)) {
    return null;
  }
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  const date = new Date(`${iso}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso || date.getTime() > now.getTime()) {
    return null;
  }
  return iso;
};

export const validateLoginInput = ({ email, password }: LoginValidationInput): string | null => {
  if (!email.trim() || !password.trim()) {
    return COPY.authEmailPasswordRequired;
  }
  return null;
};

export const validateSignupInput = (
  input: SignupValidationInput,
  now = new Date(),
): { birthDate: string } | { error: string } => {
  const loginError = validateLoginInput(input);
  if (loginError) return { error: loginError };

  const trimmedPassword = input.password.trim();
  if (trimmedPassword.length < PASSWORD_MIN_LENGTH) return { error: COPY.passwordTooShort };
  if (trimmedPassword.length > PASSWORD_MAX_LENGTH) return { error: COPY.passwordTooLong };
  if (trimmedPassword.toLowerCase() === input.email.trim().toLowerCase()) {
    return { error: COPY.passwordEqualsEmail };
  }

  const birthDate = parseBirthDate(input.day, input.month, input.year, now);
  if (!birthDate) return { error: COPY.authDateOfBirthInvalid };

  if (!input.agreedPrivacy) return { error: COPY.privacyConsentRequired };

  if (!input.agreedPrivacy) return { error: COPY.privacyConsentRequired };

  return { birthDate };
};

export type ResetValidationInput = {
  email: string;
  code: string;
  newPassword: string;
};

export const validateResetInput = (input: ResetValidationInput): string | null => {
  const trimmedPassword = input.newPassword.trim();
  if (!trimmedPassword || trimmedPassword.length < PASSWORD_MIN_LENGTH) return COPY.passwordTooShort;
  if (trimmedPassword.length > PASSWORD_MAX_LENGTH) return COPY.passwordTooLong;
  if (trimmedPassword.toLowerCase() === input.email.trim().toLowerCase()) {
    return COPY.passwordEqualsEmail;
  }
  return null;
};
