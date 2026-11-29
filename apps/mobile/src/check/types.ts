import { RESULT_LABELS, type CategoryId } from '@unveil/shared';

export type CheckLabel = (typeof RESULT_LABELS)[keyof typeof RESULT_LABELS];

export type CheckRequest = {
  category: CategoryId;
  barcode?: string;
  number?: string;
};

export type CheckRecord = {
  label: CheckLabel;
  productName?: string;
  number?: string;
  holder?: string;
  expiry?: string;
  sourceName: string;
  checkedAt: string;
  sourceUrl: string;
  differingFields?: string[];
  reason?: string;
};

export interface CheckRepository {
  check(input: CheckRequest): Promise<CheckRecord>;
}
