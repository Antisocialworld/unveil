import { COPY, RESULT_LABELS } from '@unveil/shared';
import { api } from '../api/client';
import { getSession } from '../api/session';
import type { CheckRecord, CheckRepository, CheckRequest } from './types';

export const unavailableRecord = (reason: string = COPY.couldNotCheckHint): CheckRecord => ({
  sourceId: 'unavailable',
  label: RESULT_LABELS.unchecked,
  sourceName: COPY.sourceNotNamed,
  checkedOn: new Date().toISOString(),
  sourceUrl: '',
  reasonCode: 'SOURCE_DOWN',
  reason,
});

const shouldUseDevFake = (): boolean => __DEV__ && process.env.EXPO_PUBLIC_DEV_FAKE_CHECK === '1';

const apiRepository: CheckRepository = {
  async check(input: CheckRequest) {
    const session = await getSession();
    if (!session?.token) return [unavailableRecord()];
    try {
      const response = await api.check(session.token, {
        category: input.category,
        market: input.market ?? 'NG',
        ...(input.number?.trim() ? { number: input.number.trim() } : {}),
        ...(input.barcode?.trim() ? { barcode: input.barcode.trim() } : {}),
        ...(input.name?.trim() ? { name: input.name.trim() } : {}),
        ...(input.maker?.trim() ? { maker: input.maker.trim() } : {}),
        ...(input.form?.trim() ? { form: input.form.trim() } : {}),
        confirmed: true,
      });
      return response.cards.map((card) => ({ ...card }));
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message.toLowerCase().includes('network')) return [unavailableRecord(COPY.checkReasonOffline)];
      return [unavailableRecord()];
    }
  },
};

let devRepository: CheckRepository | undefined;

export const getCheckRepository = (): CheckRepository => {
  if (shouldUseDevFake()) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy-load dev-only repository inside __DEV__ guard
    devRepository ??= (require('./devCheckRepository') as { devCheckRepository: CheckRepository }).devCheckRepository;
    return devRepository;
  }
  return apiRepository;
};
