import { getSupportEmail, type SupportContactResponse } from '@unveil/shared';

export const readSupportContact = (): SupportContactResponse => ({
  supportEmail: getSupportEmail() ?? null,
});
