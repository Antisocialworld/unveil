import { prisma as defaultPrisma } from './prisma';

type UserPreferenceDb = {
  user: {
    update: (args: {
      where: { id: string };
      data: { saveHistory: boolean };
    }) => Promise<{ saveHistory: boolean }>;
  };
};

export const readSaveHistoryPreference = (user: { saveHistory: boolean }): boolean => user.saveHistory;

export const updateSaveHistoryPreference = async (
  userId: string,
  saveHistory: boolean,
  prismaClient: UserPreferenceDb = defaultPrisma,
): Promise<boolean> => {
  const updated = await prismaClient.user.update({
    where: { id: userId },
    data: { saveHistory },
  });
  return updated.saveHistory;
};
