import fs from 'node:fs';
import path from 'node:path';

const DAY_MS = 24 * 60 * 60 * 1000;
const LOCK_MAX_AGE_MS = 30 * 60 * 1000;

/**
 * @param {string} datePart
 * @returns {number | null}
 */
const parseIsoDateUtc = (datePart) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  return utc;
};

/**
 * Checks whether `<prefix>-<date>.meta.json` exists with `rowCount > 0`.
 * @param {string} outDir
 * @param {string} prefix
 * @param {string} datePart
 * @returns {boolean}
 */
export const hasNonZeroSnapshotRows = (outDir, prefix, datePart) => {
  const metaPath = path.join(outDir, `${prefix}-${datePart}.meta.json`);
  if (!fs.existsSync(metaPath)) return true;
  try {
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    return typeof meta?.rowCount === 'number' ? meta.rowCount > 0 : true;
  } catch {
    return true;
  }
};

/**
 * Returns the most recent snapshot date (YYYY-MM-DD) within the last `maxAgeDays` days, or null.
 * @param {readonly string[]} filenames
 * @param {string} prefix
 * @param {Date} [now]
 * @param {number} [maxAgeDays]
 * @param {(datePart: string) => boolean} [isNonEmpty]
 * @returns {string | null}
 */
export const findRecentSnapshotDate = (
  filenames,
  prefix,
  now = new Date(),
  maxAgeDays = 7,
  isNonEmpty,
) => {
  const pattern = new RegExp(`^${prefix}-(\\d{4}-\\d{2}-\\d{2})\\.json$`);
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  /** @type {string | null} */
  let latest = null;
  let latestUtc = -Infinity;

  for (const name of filenames) {
    const match = pattern.exec(name);
    if (!match?.[1]) continue;
    const fileUtc = parseIsoDateUtc(match[1]);
    if (fileUtc === null) continue;
    if (isNonEmpty && !isNonEmpty(match[1])) continue;
    const diffDays = (todayUtc - fileUtc) / DAY_MS;
    if (diffDays >= 0 && diffDays < maxAgeDays && fileUtc > latestUtc) {
      latestUtc = fileUtc;
      latest = match[1];
    }
  }
  return latest;
};

/**
 * @param {string} outDir
 * @param {string} sourceName
 * @param {Date} [now]
 * @returns {{ acquired: boolean, lockPath: string }}
 */
export const acquireSnapshotLock = (outDir, sourceName, now = new Date()) => {
  fs.mkdirSync(outDir, { recursive: true });
  const lockPath = path.join(outDir, `.${sourceName}.lock`);

  if (fs.existsSync(lockPath)) {
    const stat = fs.statSync(lockPath);
    if (now.getTime() - stat.mtimeMs < LOCK_MAX_AGE_MS) {
      return { acquired: false, lockPath };
    }
    fs.rmSync(lockPath, { force: true });
  }

  try {
    fs.writeFileSync(lockPath, now.toISOString(), { flag: 'wx' });
    return { acquired: true, lockPath };
  } catch {
    return { acquired: false, lockPath };
  }
};

/** @param {string} lockPath */
export const releaseSnapshotLock = (lockPath) => {
  fs.rmSync(lockPath, { force: true });
};
