import type { User } from '@prisma/client';
import type { AvatarId, CategoryId, MarketId, MeResponse } from '@unveil/shared';

export const toMeResponse = (user: User): MeResponse => ({
  onboarded: user.onboardedAt !== null,
  avatarId: user.avatarId as AvatarId | null,
  market: user.market as MarketId | null,
  categories: user.categories as CategoryId[],
  saveHistory: user.saveHistory,
});
