import { NAFDAC_NUMBER_PATTERN, tidyRegistrationNumber } from '@unveil/shared';
import { z } from 'zod';
import { stripTrailingMarks } from '../compare';
import type { AdapterReply, CheckInput, CheckSource, RecordFields } from '../types';
import { nafdacBase, nafdacUserAgent } from './nafdacBase';

const GREENBOOK_TIMEOUT_MS = 10_000;

const greenbookRowSchema = z.object({
  product_name: z.string().nullish(),
  NAFDAC: z.string().nullish(),
  form_name: z.string().nullish(),
  strength: z.string().nullish(),
  applicant_name: z.string().nullish(),
  approval_date: z.string().nullish(),
  expiry_date: z.string().nullish(),
  status: z.string().nullish(),
  category_name: z.string().nullish(),
});

const greenbookResponseSchema = z.object({
  data: z.array(greenbookRowSchema),
});

export const buildGreenbookUrl = (number: string): string => {
  const url = new URL('https://greenbook.nafdac.gov.ng/');
  url.searchParams.set('draw', '1');
  url.searchParams.set('columns[5][data]', 'NAFDAC');
  url.searchParams.set('columns[5][name]', 'NAFDAC');
  url.searchParams.set('columns[5][searchable]', 'true');
  url.searchParams.set('columns[5][orderable]', 'true');
  url.searchParams.set('columns[5][search][value]', tidyRegistrationNumber(number));
  url.searchParams.set('columns[5][search][regex]', 'false');
  url.searchParams.set('order[0][column]', '0');
  url.searchParams.set('order[0][dir]', 'asc');
  url.searchParams.set('start', '0');
  url.searchParams.set('length', '10');
  url.searchParams.set('search[value]', '');
  url.searchParams.set('search[regex]', 'false');
  return url.toString();
};

const toRecordFields = (row: z.infer<typeof greenbookRowSchema>): RecordFields => ({
  ...(row.product_name ? { productName: stripTrailingMarks(row.product_name) } : {}),
  ...(row.NAFDAC ? { number: tidyRegistrationNumber(row.NAFDAC) } : {}),
  ...(row.applicant_name?.trim() ? { holder: row.applicant_name.trim() } : {}),
  ...(row.form_name?.trim() ? { form: row.form_name.trim() } : {}),
  ...(row.strength?.trim() ? { strength: row.strength.trim() } : {}),
  ...(row.approval_date?.trim() ? { approvalDate: row.approval_date.trim() } : {}),
  ...(row.expiry_date?.trim() ? { expiry: row.expiry_date.trim() } : {}),
  ...(row.status?.trim() ? { recordStatus: row.status.trim() } : {}),
});

export const parseGreenbookResponse = (raw: unknown, number: string): AdapterReply => {
  const parsed = greenbookResponseSchema.parse(raw);
  const target = tidyRegistrationNumber(number);
  const exactRows = parsed.data
    .filter((row) => row.NAFDAC && tidyRegistrationNumber(row.NAFDAC) === target)
    .map(toRecordFields);

  if (exactRows.length === 0) return { kind: 'no_match' };
  if (exactRows.length === 1) return { kind: 'match', record: exactRows[0]! };
  return { kind: 'many_rows', rows: exactRows };
};

const queryGreenbook = async (input: CheckInput): Promise<AdapterReply> => {
  const userAgent = nafdacUserAgent();
  if (!userAgent) throw new Error('NAFDAC_USER_AGENT_MISSING');
  if (!input.number) return { kind: 'not_identified' };

  const response = await fetch(buildGreenbookUrl(input.number), {
    method: 'GET',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      'User-Agent': userAgent,
    },
    signal: AbortSignal.timeout(GREENBOOK_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`GREENBOOK_HTTP_${response.status}`);
  const json: unknown = await response.json();
  return parseGreenbookResponse(json, input.number);
};

export const nafdacGreenbookSource: CheckSource = {
  ...nafdacBase,
  id: 'nafdac-greenbook',
  name: 'NAFDAC Greenbook',
  covers: ['drugs', 'veterinary'],
  // Stays LINK_OUT until the owner runs the fixture tests green.
  status: 'LINK_OUT',
  coverage: 'PARTIAL',
  linkOutUrl: 'https://greenbook.nafdac.gov.ng/',
  linkAllowlist: ['https://greenbook.nafdac.gov.ng/'],
  idFormats: [NAFDAC_NUMBER_PATTERN],
  query: queryGreenbook,
};
