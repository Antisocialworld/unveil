import { createHash } from 'node:crypto';
import fs from 'node:fs';

/**
 * Streams a public snapshot file and returns its SHA-256 hex digest.
 * @param {string} filePath
 * @returns {Promise<string>}
 */
export const fingerprintFile = (filePath) =>
  new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });

/**
 * Compares a file's SHA-256 hex digest against an expected hex string.
 * @param {string} filePath
 * @param {string} hex
 * @returns {Promise<boolean>}
 */
export const sameFingerprint = async (filePath, hex) => {
  const actual = await fingerprintFile(filePath);
  return actual.toLowerCase() === hex.trim().toLowerCase();
};
