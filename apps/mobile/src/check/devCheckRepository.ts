import { COPY, RESULT_LABELS } from '@unveil/shared';
import type { CheckRecord, CheckRepository } from './types';

const sample = (overrides: Partial<CheckRecord>): CheckRecord => ({
  label: RESULT_LABELS.unchecked,
  sourceName: COPY.devSource,
  checkedAt: new Date().toISOString(),
  sourceUrl: '',
  ...overrides,
});

export const devCheckRepository: CheckRepository = {
  async check({ category, number, barcode }) {
    if (category === 'electronics') {
      return sample({ label: RESULT_LABELS.unchecked, number: number?.trim(), reason: COPY.couldNotCheckHint });
    }
    const marker = number?.trim().slice(-1);
    if (marker === '1') {
      return sample({
        label: RESULT_LABELS.found,
        productName: COPY.devProduct,
        number: number?.trim() || COPY.devNumber,
        holder: COPY.devHolder,
        expiry: COPY.devExpiry,
        sourceUrl: COPY.devUrl,
      });
    }
    if (marker === '2') {
      return sample({ label: RESULT_LABELS.none, number: number?.trim(), sourceUrl: COPY.devUrl });
    }
    if (marker === '3') {
      return sample({
        label: RESULT_LABELS.differs,
        productName: COPY.devProduct,
        number: number?.trim() || COPY.devNumber,
        holder: COPY.devHolder,
        expiry: COPY.devExpiry,
        differingFields: [COPY.holder],
        sourceUrl: COPY.devUrl,
      });
    }
    if (barcode && !number) {
      return sample({ label: RESULT_LABELS.unchecked, number: barcode, reason: COPY.devReason });
    }
    return sample({ label: RESULT_LABELS.unchecked, number: number?.trim(), reason: COPY.devReason });
  },
};
