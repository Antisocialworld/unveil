import { COPY, RESULT_LABELS } from '@unveil/shared';
import type { CheckRecord, CheckRepository } from './types';

export const unavailableRecord = (): CheckRecord => ({
  label: RESULT_LABELS.unchecked,
  sourceName: COPY.notAvailable,
  checkedAt: new Date().toISOString(),
  sourceUrl: '',
  reason: COPY.couldNotCheckHint,
});

const unavailableRepository: CheckRepository = {
  async check() {
    return unavailableRecord();
  },
};

let devRepository: CheckRepository | undefined;

export const getCheckRepository = (): CheckRepository => {
  if (!__DEV__) return unavailableRepository;
  devRepository ??= (require('./devCheckRepository') as { devCheckRepository: CheckRepository }).devCheckRepository;
  return devRepository;
};
