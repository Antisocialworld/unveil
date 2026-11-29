import banned from './banned-words.json';

export const BANNED_WORDS: readonly string[] = banned;

const pattern = new RegExp(`\\b(?:${BANNED_WORDS.join('|')})\\b`, 'i');

export const lintStrings = (strings: readonly string[]): string[] => strings.filter((value) => pattern.test(value));

export const quoteFromRegulator = (source: string, text: string): string => `${source}: “${text}”`;
