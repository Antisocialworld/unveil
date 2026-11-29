import argon2 from 'argon2';

const options = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

const dummyValue = 'comparison-only';

let comparisonHash: string | undefined;

export const hashSecret = (value: string): Promise<string> => argon2.hash(value, options);

export const verifySecret = async (hash: string, value: string): Promise<boolean> => {
  try {
    return await argon2.verify(hash, value);
  } catch {
    return false;
  }
};

export const verifyAgainstComparisonHash = async (value: string): Promise<boolean> => {
  comparisonHash ??= await hashSecret(dummyValue);
  return verifySecret(comparisonHash, value);
};

export const dummyArgon2Work = async (value?: string): Promise<void> => {
  if (value === undefined) await hashSecret(dummyValue);
  else await verifyAgainstComparisonHash(value);
};
