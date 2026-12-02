import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Resolves repo-level paths relative to a script under `scripts/`.
 * @param {string} scriptMetaUrl
 * @returns {{ repoRoot: string, envPath: string, snapshotDir: string }}
 */
export const resolveSnapshotPaths = (scriptMetaUrl) => {
  const scriptDir = path.dirname(fileURLToPath(scriptMetaUrl));
  const repoRoot = path.resolve(scriptDir, '..');
  return {
    repoRoot,
    envPath: path.join(repoRoot, 'apps/web/.env'),
    snapshotDir: path.join(repoRoot, 'apps/web/data/snapshots'),
  };
};

/**
 * Parses KEY=VALUE lines from an env file without logging any values.
 * @param {string} text
 * @returns {Record<string, string>}
 */
export const parseEnvText = (text) => {
  /** @type {Record<string, string>} */
  const parsed = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    if (!/^[A-Z0-9_]+$/.test(key)) continue;
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
      (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
    ) {
      value = value.slice(1, -1);
    }
    parsed[key] = value;
  }
  return parsed;
};

/** @param {string} key */
const isAllowedSnapshotEnvKey = (key) => key === 'NAFDAC_USER_AGENT' || key.startsWith('CHECK_KILL_');

/**
 * Loads unset/blank allowed snapshot keys (`NAFDAC_USER_AGENT`, `CHECK_KILL_*`)
 * from `envPath` into `targetEnv` (never overwrites non-empty values).
 * @param {string} envPath
 * @param {Record<string, string | undefined>} [targetEnv]
 */
export const loadEnvFileIfPresent = (envPath, targetEnv = process.env) => {
  if (!fs.existsSync(envPath)) return;
  const entries = parseEnvText(fs.readFileSync(envPath, 'utf8'));
  for (const [key, value] of Object.entries(entries)) {
    if (!isAllowedSnapshotEnvKey(key)) continue;
    const current = targetEnv[key];
    if (current === undefined || current.trim() === '') {
      targetEnv[key] = value;
    }
  }
};
