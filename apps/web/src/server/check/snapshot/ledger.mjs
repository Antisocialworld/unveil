import fs from 'node:fs';
import path from 'node:path';

/**
 * @typedef {{
 *   ranAt: string,
 *   source: string,
 *   file: string,
 *   rows: number,
 *   statusCounts: Record<string, number>,
 *   userAgentName: string,
 *   sha256: string,
 *   status?: 'ok' | 'failed',
 *   error?: string,
 * }} SnapshotLedgerEntry
 */

/**
 * Extracts only the User-Agent product/name token (never any email or parenthetical).
 * @param {string} userAgent
 * @returns {string}
 */
export const extractUserAgentName = (userAgent) => userAgent.split('(')[0].trim();

/**
 * Appends one JSON line to `<dir>/ledger.jsonl` without rewriting existing lines.
 * @param {string} dir
 * @param {SnapshotLedgerEntry} entry
 */
export const appendLedgerLine = (dir, entry) => {
  fs.mkdirSync(dir, { recursive: true });
  const ledgerPath = path.join(dir, 'ledger.jsonl');
  fs.appendFileSync(ledgerPath, `${JSON.stringify(entry)}\n`, { encoding: 'utf8' });
};
