export const NAFDAC_NUMBER_PATTERN = /^[A-Z0-9]{2,3}-\d{4,6}[A-Z]?$/;
export const BARCODE_PATTERN = /^(\d{8}|\d{12,14})$/;

export const tidyRegistrationNumber = (value: string): string => {
  const normalized = value
    .trim()
    .toUpperCase()
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s*/g, '-');

  if (!normalized.includes(' ')) return normalized;
  if (/^[^\s-]+ [^\s-]+$/.test(normalized)) {
    const withHyphen = normalized.replace(' ', '-');
    if (NAFDAC_NUMBER_PATTERN.test(withHyphen)) return withHyphen;
  }
  return normalized;
};

export const normaliseScannedCode = (value: string): string => value.trim().toUpperCase();

export const isRegistrationNumber = (value: string): boolean => NAFDAC_NUMBER_PATTERN.test(tidyRegistrationNumber(value));

export const isBarcode = (value: string): boolean => BARCODE_PATTERN.test(value.trim());

export type ScannedCodeRoute =
  | { kind: 'number'; value: string }
  | { kind: 'barcode'; value: string }
  | { kind: 'other' };

export const routeScannedCode = (raw: string): ScannedCodeRoute => {
  const trimmed = raw.trim();
  if (!trimmed) return { kind: 'other' };
  const tidied = tidyRegistrationNumber(trimmed);
  if (NAFDAC_NUMBER_PATTERN.test(tidied)) return { kind: 'number', value: tidied };
  if (BARCODE_PATTERN.test(trimmed)) return { kind: 'barcode', value: trimmed };
  return { kind: 'other' };
};
