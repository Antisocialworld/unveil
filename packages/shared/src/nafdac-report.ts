import type { CategoryId } from './choices';

// Owner flips this after comparing the numbers and email with the releases, character by character.
export const REPORT_ROW_ENABLED = false;

// PRD A5c contact data. All NAFDAC contact values live in this one file.
export const NAFDAC_REPORT = {
  complaints: { label: '0800-1-NAFDAC (0800-1-623322)', tel: '08001623322' },
  enquiries: { label: '0700-1-NAFDAC (0700-1-623322)', tel: '07001623322' },
  email: 'reforms@nafdac.gov.ng',
} as const;

export const NAFDAC_GREENBOOK_URL = 'https://greenbook.nafdac.gov.ng';
export const NAFDAC_REGISTRATION_URL = 'https://registration.nafdac.gov.ng';
export const NAFDAC_SIDE_EFFECT_URL = 'https://nafdac.medsafety.io';

export const NAFDAC_TOOL_LINKS: Partial<Record<CategoryId, string>> = {
  drugs: NAFDAC_GREENBOOK_URL,
  food: NAFDAC_REGISTRATION_URL,
  drinks: NAFDAC_REGISTRATION_URL,
  veterinary: NAFDAC_REGISTRATION_URL,
};

export const NAFDAC_LINK_ALLOWLIST: readonly string[] = [
  NAFDAC_GREENBOOK_URL,
  NAFDAC_REGISTRATION_URL,
  NAFDAC_SIDE_EFFECT_URL,
];

export const nafdacToolUrl = (category: CategoryId | undefined): string | undefined => {
  if (!category) return undefined;
  const url = NAFDAC_TOOL_LINKS[category];
  return url && NAFDAC_LINK_ALLOWLIST.includes(url) ? url : undefined;
};
