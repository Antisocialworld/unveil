import type { CheckSource } from '../types';
import { nafdacBase, nafdacGuardedQuery } from './nafdacBase';

export const nafdacNapamsSource: CheckSource = {
  ...nafdacBase,
  id: 'nafdac-napams',
  name: 'NAFDAC NAPAMS',
  covers: ['veterinary'],
  // reCAPTCHA; no reader
  status: 'LINK_OUT',
  linkOutUrl: 'https://registration.nafdac.gov.ng',
  linkAllowlist: ['https://registration.nafdac.gov.ng'],
  idFormats: [],
  query: async (input) => nafdacGuardedQuery('nafdac-napams', input),
};