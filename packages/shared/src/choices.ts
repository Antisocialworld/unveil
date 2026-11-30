export const AVATAR_IDS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'a9', 'a10', 'a11', 'a12'] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

export const MARKETS = [
  { id: 'NG', label: 'Nigeria', enabled: true },
  { id: 'GH', label: 'Ghana', enabled: false },
  { id: 'KE', label: 'Kenya', enabled: false },
] as const;
export type MarketId = 'NG';

export const CATEGORY_IDS = ['food', 'skincare', 'drugs', 'drinks', 'electronics', 'pesticides', 'veterinary'] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const CATEGORIES: readonly { id: CategoryId; label: string }[] = [
  { id: 'food', label: 'Food' },
  { id: 'skincare', label: 'Skincare' },
  { id: 'drugs', label: 'Drugs' },
  { id: 'drinks', label: 'Drinks' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'pesticides', label: 'Pesticides' },
  { id: 'veterinary', label: 'Veterinary' },
];
