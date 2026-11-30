import type { CheckSource } from '../types';
import { nafdacBase, nafdacGuardedQuery } from './nafdacBase';

export const nafdacFoodSource: CheckSource = {
  ...nafdacBase,
  id: 'nafdac-food',
  name: 'NAFDAC Food Product Registration',
  covers: ['food', 'drinks'],
  // 3,000 records, whole-table download; owner decision pending
  status: 'LINK_OUT',
  coverage: 'PARTIAL',
  linkOutUrl: 'https://nafdac.gov.ng/food-products-database/',
  linkAllowlist: ['https://nafdac.gov.ng/food-products-database/'],
  idFormats: [],
  query: async (input) => nafdacGuardedQuery('nafdac-food', input),
};