import { COPY } from '@unveil/shared';
import type { CheckSource, CheckInput, AdapterReply } from './types';
import { openFoodFactsSource } from './adapters/openFoodFacts';
import { openFdaSource } from './adapters/openFda';
import { nafdacFoodSource } from './adapters/nafdacFood';
import { nafdacGreenbookSource } from './adapters/nafdacGreenbook';
import { nafdacNapamsSource } from './adapters/nafdacNapams';
import { nafdacIrimsSource } from './adapters/nafdacIrims';

export const isKillSwitched = (sourceId: string): boolean => process.env[`CHECK_KILL_${sourceId.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`] === '1';

export const canQueryStatus = (status: CheckSource['status']): boolean => status === 'ACTIVE';

// M4: these sources never produce a card or a count.
export const isHiddenStatus = (status: CheckSource['status']): boolean =>
  status === 'DISABLED' || status === 'WATCH' || status === 'AGREEMENT_PENDING';

export const allowedSourceUrl = (source: Pick<CheckSource, 'linkOutUrl' | 'linkAllowlist'>): string | undefined =>
  source.linkAllowlist.includes(source.linkOutUrl) && source.linkOutUrl.startsWith('https://')
    ? source.linkOutUrl
    : undefined;

export const sourcesForInput = (input: CheckInput): CheckSource[] => {
  const sources = [
    nafdacFoodSource,
    nafdacGreenbookSource,
    nafdacNapamsSource,
    nafdacIrimsSource,
    openFdaSource,
    openFoodFactsSource,
  ];
  return sources.filter((source) => source.covers.includes(input.category));
};

export const formatAccepted = (source: CheckSource): boolean => {
  if (source.idFormats.length === 0) return false;
  const candidates = [source.id === 'openfoodfacts' ? undefined : inputNumber(source), source.id === 'openfoodfacts' ? inputBarcode(source) : undefined].filter(Boolean) as string[];
  if (candidates.length === 0) return false;
  return candidates.some((value) => source.idFormats.some((re) => re.test(value)));
};

const inputNumber = (_source: CheckSource): string | undefined => undefined;
const inputBarcode = (_source: CheckSource): string | undefined => undefined;

export const sourceAcceptsInput = (source: CheckSource, input: CheckInput): boolean => {
  if (source.idFormats.length === 0) return false;
  const values = source.id === 'openfoodfacts' ? [input.barcode] : [input.number];
  return values.some((value) => typeof value === 'string' && source.idFormats.some((re) => re.test(value.trim())));
};