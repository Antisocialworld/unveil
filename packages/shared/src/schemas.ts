import { z } from 'zod';
import { AVATAR_IDS, CATEGORY_IDS } from './choices';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from './config';
import { ERROR_CODES } from './errors';
import { RESULT_LABEL_VALUES } from './labels';

const plainText = (max: number) =>
  z.string().trim().min(1).max(max).regex(/^[^\u0000-\u001F\u007F]+$/, 'Use plain text only.');

const emailField = plainText(254).email();

const passwordField = z.string().trim().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH).regex(/^[^\u0000-\u001F\u007F]+$/, 'Use plain text only.');

const dateOfBirthField = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD.').refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && date.getTime() <= Date.now();
}, 'Date of birth must be a past date.');

const codeField = z.string().trim().regex(/^\d{6}$/, 'Use six digits.');

const avatarField = z.enum(AVATAR_IDS);
const marketField = z.literal('NG');
const categoryField = z.enum(CATEGORY_IDS);
const categoriesField = z.array(categoryField).min(1).max(CATEGORY_IDS.length);
const reasonCodeField = z.enum(['NOT_IDENTIFIED', 'OUT_OF_SCOPE', 'LINK_ONLY', 'SOURCE_DOWN', 'OFFLINE', 'DETAILS_MISSING', 'MANY_MATCHES']);

const withPasswordNotEmail = (value: { email: string; password: string }, ctx: z.RefinementCtx) => {
  if (value.password.toLowerCase() === value.email.toLowerCase()) {
    ctx.addIssue({ code: 'custom', path: ['password'], message: 'Password must differ from email.' });
  }
};

export const signupBody = z.object({ email: emailField, password: passwordField, dateOfBirth: dateOfBirthField }).strict().superRefine(withPasswordNotEmail);
export const loginBody = z.object({ email: emailField, password: passwordField }).strict().superRefine(withPasswordNotEmail);
export const forgotBody = z.object({ email: emailField }).strict();
export const resetBody = z.object({ email: emailField, code: codeField, newPassword: passwordField }).strict().superRefine((value, ctx) => {
  if (value.newPassword.toLowerCase() === value.email.toLowerCase()) {
    ctx.addIssue({ code: 'custom', path: ['newPassword'], message: 'Password must differ from email.' });
  }
});
export const confirmEmailBody = z.object({ email: emailField, code: codeField }).strict();
export const resendCodeBody = z.object({ email: emailField }).strict();
export const logoutBody = z.object({}).strict();
export const deleteAccountBody = z.object({ password: passwordField }).strict();
export const onboardingBody = z
  .object({ avatarId: avatarField, market: marketField.optional().default('NG'), categories: categoriesField })
  .strict();

export const signupResponse = z.object({ needsConfirmation: z.literal(true) }).strict();
export const loginResponse = z.union([
  z.object({ token: z.string().min(1), needsConfirmation: z.literal(false).optional() }).strict(),
  z.object({ needsConfirmation: z.literal(true) }).strict(),
]);
export const confirmEmailResponse = z.object({ token: z.string().min(1) }).strict();
export const messageResponse = z.object({ message: z.string().min(1) }).strict();
export const meResponse = z.object({
  onboarded: z.boolean(),
  avatarId: z.union([avatarField, z.null()]),
  market: z.union([marketField, z.null()]),
  categories: z.array(categoryField),
  saveHistory: z.boolean(),
}).strict();
export const onboardingResponse = meResponse;
export const historyPreferenceBody = z.object({ saveHistory: z.boolean() }).strict();
export const historyPreferenceResponse = z.object({ saveHistory: z.boolean() }).strict();
export const historyItem = z
  .object({
    id: z.string().uuid(),
    category: categoryField,
    number: plainText(64).optional(),
    barcode: plainText(64).optional(),
    productName: plainText(256).optional(),
    label: z.enum(RESULT_LABEL_VALUES),
    sourceName: plainText(256).optional(),
    sourceId: plainText(64).optional(),
    asOf: z.string().datetime().optional(),
    checkedAt: z.string().datetime(),
  })
  .strict();
export const historyListResponse = z.object({ items: z.array(historyItem) }).strict();
export const packDataExportItem = z.object({
  id: z.string().uuid(),
  barcode: plainText(64).optional(),
  number: plainText(64).optional(),
  name: plainText(256).optional(),
  maker: plainText(256).optional(),
  form: plainText(128).optional(),
  createdAt: z.string().datetime(),
}).strict();
export const supportContactResponse = z.object({
  supportEmail: z.union([emailField, z.null()]),
}).strict();
export const meExportResponse = z.object({
  user: z.object({
    email: emailField,
    ageGatePassed: z.boolean(),
    avatarId: z.union([avatarField, z.null()]),
    market: z.union([marketField, z.null()]),
    categories: z.array(categoryField),
    saveHistory: z.boolean(),
    onboardedAt: z.union([z.string().datetime(), z.null()]),
    createdAt: z.string().datetime(),
  }).strict(),
  history: z.array(historyItem),
  packData: z.array(packDataExportItem),
}).strict();
export const historyCreateBody = z
  .object({
    category: categoryField,
    number: plainText(64).optional(),
    barcode: plainText(64).optional(),
    productName: plainText(256).optional(),
    label: z.enum(RESULT_LABEL_VALUES),
    sourceName: plainText(256).optional(),
    sourceId: plainText(64).optional(),
    asOf: z.string().datetime().optional(),
    checkedAt: z.string().datetime().optional(),
  })
  .strict();

export const checkCard = z.object({
  sourceId: plainText(64),
  sourceName: plainText(256),
  label: z.enum(RESULT_LABEL_VALUES),
  reasonCode: reasonCodeField.optional(),
  reason: plainText(512).optional(),
  asOf: z.string().datetime().optional(),
  checkedOn: z.string().datetime(),
  country: plainText(64).optional(),
  sourceUrl: z.string().trim().max(2048).optional(),
  productName: plainText(256).optional(),
  number: plainText(64).optional(),
  barcode: plainText(64).optional(),
  holder: plainText(256).optional(),
  form: plainText(128).optional(),
  expiry: plainText(64).optional(),
  differingFields: z.array(plainText(64)).max(16).optional(),
  recordStatus: plainText(128).optional(),
  isCommunity: z.boolean().optional(),
  attribution: plainText(512).optional(),
}).strict();

export const checkResponse = z.object({
  cards: z.array(checkCard).min(1),
}).strict();

export const checkBody = z.object({
  category: categoryField,
  market: marketField,
  number: plainText(64).optional(),
  barcode: plainText(64).optional(),
  name: plainText(256).optional(),
  maker: plainText(256).optional(),
  form: plainText(128).optional(),
  confirmed: z.literal(true),
}).strict();
export const errorResponse = z.object({
  code: z.enum(ERROR_CODES),
  message: z.string().min(1),
}).strict();

export type SignupBody = z.infer<typeof signupBody>;
export type LoginBody = z.infer<typeof loginBody>;
export type ForgotBody = z.infer<typeof forgotBody>;
export type ResetBody = z.infer<typeof resetBody>;
export type ConfirmEmailBody = z.infer<typeof confirmEmailBody>;
export type ResendCodeBody = z.infer<typeof resendCodeBody>;
export type ConfirmEmailResponse = z.infer<typeof confirmEmailResponse>;
export type DeleteAccountBody = z.infer<typeof deleteAccountBody>;
export type OnboardingBody = z.infer<typeof onboardingBody>;
export type OnboardingInput = z.input<typeof onboardingBody>;
export type HistoryItem = z.infer<typeof historyItem>;
export type HistoryCreateBody = z.infer<typeof historyCreateBody>;
export type CheckCard = z.infer<typeof checkCard>;
export type CheckResponse = z.infer<typeof checkResponse>;
export type CheckBody = z.infer<typeof checkBody>;
export type MeResponse = z.infer<typeof meResponse>;
export type SupportContactResponse = z.infer<typeof supportContactResponse>;
export type PackDataExportItem = z.infer<typeof packDataExportItem>;
export type MeExportResponse = z.infer<typeof meExportResponse>;
export type HistoryPreferenceBody = z.infer<typeof historyPreferenceBody>;
export type HistoryPreferenceResponse = z.infer<typeof historyPreferenceResponse>;
