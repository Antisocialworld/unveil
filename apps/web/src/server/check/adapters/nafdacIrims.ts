import { NAFDAC_NUMBER_PATTERN, tidyRegistrationNumber } from '@unveil/shared';
import { z } from 'zod';
import type { AdapterReply, CheckInput, CheckSource } from '../types';
import { nafdacBase, nafdacUserAgent } from './nafdacBase';

const IRIMS_TIMEOUT_MS = 10_000;

const irimsDataSchema = z.object({
  registration_no: z.string().nullish(),
  brand_name: z.string().nullish(),
  common_name: z.string().nullish(),
  dosage_form: z.string().nullish(),
  holder: z.string().nullish(),
  registration_date: z.string().nullish(),
  expiry_date: z.string().nullish(),
});

const irimsResponseSchema = z.object({
  success: z.literal(true),
  status: z.enum(['valid', 'not_found']),
  data: irimsDataSchema.nullish(),
});

export const buildIrimsUrl = (number: string): string => {
  const url = new URL('https://services.nafdac.gov.ng/api/publicaccess/verifyProductRegistration');
  url.searchParams.set('registration_no', tidyRegistrationNumber(number));
  url.searchParams.set('system_language_id', '1');
  return url.toString();
};

export const parseIrimsResponse = (raw: unknown): AdapterReply => {
  const parsed = irimsResponseSchema.parse(raw);
  if (parsed.status === 'not_found') return { kind: 'no_match' };
  if (!parsed.data) throw new Error('IRIMS_MISSING_DATA');

  const datesUnknown = !parsed.data.expiry_date?.trim();
  return {
    kind: 'quoted_status',
    status: parsed.status,
    record: {
      ...(parsed.data.brand_name?.trim() ? { productName: parsed.data.brand_name.trim() } : {}),
      ...(parsed.data.registration_no ? { number: tidyRegistrationNumber(parsed.data.registration_no) } : {}),
      ...(parsed.data.holder?.trim() ? { holder: parsed.data.holder.trim() } : {}),
      ...(parsed.data.dosage_form?.trim() ? { form: parsed.data.dosage_form.trim() } : {}),
      ...(parsed.data.registration_date?.trim() ? { approvalDate: parsed.data.registration_date.trim() } : {}),
      ...(parsed.data.expiry_date?.trim() ? { expiry: parsed.data.expiry_date.trim() } : {}),
      recordStatus: parsed.status,
      datesUnknown,
    },
  };
};

const queryIrims = async (input: CheckInput): Promise<AdapterReply> => {
  const userAgent = nafdacUserAgent();
  if (!userAgent) throw new Error('NAFDAC_USER_AGENT_MISSING');
  if (!input.number) return { kind: 'not_identified' };

  const response = await fetch(buildIrimsUrl(input.number), {
    method: 'GET',
    headers: {
      'User-Agent': userAgent,
    },
    signal: AbortSignal.timeout(IRIMS_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`IRIMS_HTTP_${response.status}`);
  const json: unknown = await response.json();
  return parseIrimsResponse(json);
};

export const nafdacIrimsSource: CheckSource = {
  ...nafdacBase,
  id: 'nafdac-irims',
  name: 'NAFDAC iRIMS',
  covers: ['food', 'drinks', 'drugs', 'skincare', 'veterinary', 'pesticides'],
  // Stays LINK_OUT until the owner runs the fixture tests green.
  status: 'LINK_OUT',
  coverage: 'PARTIAL',
  linkOutUrl: 'https://services.nafdac.gov.ng',
  linkAllowlist: ['https://services.nafdac.gov.ng'],
  idFormats: [NAFDAC_NUMBER_PATTERN],
  query: queryIrims,
};
