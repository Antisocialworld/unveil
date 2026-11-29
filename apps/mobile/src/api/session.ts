import * as SecureStore from 'expo-secure-store';

const sessionKey = 'unveil.session';
const cameraAskedKey = 'unveil.cameraAsked';

export type StoredSession = {
  token: string;
  email: string;
};

export const getSession = async (): Promise<StoredSession | null> => {
  const raw = await SecureStore.getItemAsync(sessionKey);
  if (!raw) return null;
  if (!raw.trimStart().startsWith('{')) return { token: raw, email: '' };
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const token = (value as { token?: unknown }).token;
    const email = (value as { email?: unknown }).email;
    if (typeof token !== 'string' || token === '') return null;
    return { token, email: typeof email === 'string' ? email : '' };
  } catch {
    await clearSession();
    return null;
  }
};

export const saveSession = (session: StoredSession): Promise<void> =>
  SecureStore.setItemAsync(sessionKey, JSON.stringify(session));

export const clearSession = (): Promise<void> => SecureStore.deleteItemAsync(sessionKey);

export const getCameraAsked = async (): Promise<boolean> =>
  (await SecureStore.getItemAsync(cameraAskedKey)) === '1';

export const setCameraAsked = (): Promise<void> => SecureStore.setItemAsync(cameraAskedKey, '1');
