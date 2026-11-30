const MAKER_WORD_MAP: Record<string, string> = {
  nig: 'nigeria',
  ltd: 'limited',
  co: 'company',
};

export const stripTrailingMarks = (value: string): string =>
  value.replace(/(?:\s+|##|\*\*|_|\$2)+$/g, '').trim();

export const normalizeCompareText = (value: string): string =>
  stripTrailingMarks(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const normalizeMakerText = (value: string): string => {
  const base = normalizeCompareText(value);
  if (!base) return '';
  return base
    .split(' ')
    .map((word) => MAKER_WORD_MAP[word] ?? word)
    .join(' ');
};

export const sameText = (left?: string, right?: string): boolean => {
  if (!left || !right) return false;
  const a = normalizeCompareText(left);
  const b = normalizeCompareText(right);
  return Boolean(a && b && a === b);
};

export const sameMaker = (left?: string, right?: string): boolean => {
  if (!left || !right) return false;
  const a = normalizeMakerText(left);
  const b = normalizeMakerText(right);
  return Boolean(a && b && a === b);
};

export const compareFields = (
  input: { name?: string; maker?: string; form?: string },
  record: { productName?: string; holder?: string; manufacturer?: string; form?: string },
): string[] => {
  const differing: string[] = [];
  if (input.name && record.productName && !sameText(input.name, record.productName)) differing.push('product');
  if (input.maker && (record.holder || record.manufacturer)) {
    const matchesHolder = Boolean(record.holder && sameMaker(input.maker, record.holder));
    const matchesManufacturer = Boolean(record.manufacturer && sameMaker(input.maker, record.manufacturer));
    if (!matchesHolder && !matchesManufacturer) differing.push('holder');
  }
  if (input.form && record.form && !sameText(input.form, record.form)) differing.push('form');
  return differing;
};