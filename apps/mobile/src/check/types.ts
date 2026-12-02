import { RESULT_LABELS, type CategoryId, type CheckCard, type MarketId } from '@unveil/shared';

export type CheckLabel = (typeof RESULT_LABELS)[keyof typeof RESULT_LABELS];

export type CheckRequest = {
  category: CategoryId;
  market?: MarketId;
  barcode?: string;
  number?: string;
  name?: string;
  maker?: string;
  form?: string;
};

export type CheckRecord = CheckCard & {
  batch?: string;
  category?: CategoryId;
};

export interface CheckRepository {
  check(input: CheckRequest): Promise<CheckRecord[]>;
}
