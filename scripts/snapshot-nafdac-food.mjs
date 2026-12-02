import fs from 'node:fs';
import path from 'node:path';
import {
  buildFoodMeta,
  extractNinjaTableEndpoint,
  parseFoodResponse,
} from '../apps/web/src/server/check/snapshot/food.mjs';
import {
  acquireSnapshotLock,
  findRecentSnapshotDate,
  releaseSnapshotLock,
} from '../apps/web/src/server/check/snapshot/guard.mjs';
import { fingerprintFile } from '../apps/web/src/server/check/snapshot/fingerprint.mjs';
import { appendLedgerLine, extractUserAgentName } from '../apps/web/src/server/check/snapshot/ledger.mjs';
import { loadEnvFileIfPresent, resolveSnapshotPaths } from '../apps/web/src/server/check/snapshot/env.mjs';

const PAGE_URL = 'https://nafdac.gov.ng/food-products-database/';
const TABLE_ID = '19494';
const MIN_DELAY_MS = 1500;
const TIMEOUT_MS = 30_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const hasCaptcha = (text) => /g-recaptcha|h-captcha|cf-turnstile|verify you are human/i.test(text);

const fetchWithTimeoutRetry = async (url, userAgent, expectJson) => {
  let attempt = 0;
  while (attempt < 2) {
    attempt += 1;
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { 'User-Agent': userAgent },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.status === 403 || res.status === 429) {
        throw new Error(`HTTP_${res.status}_STOP`);
      }
      if (!res.ok) {
        throw new Error(`HTTP_${res.status}`);
      }
      const text = await res.text();
      if (hasCaptcha(text)) {
        throw new Error('CAPTCHA_DETECTED_STOP');
      }
      return expectJson ? JSON.parse(text) : text;
    } catch (error) {
      const isTimeout = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
      if (isTimeout && attempt === 1) continue;
      throw error;
    }
  }
  throw new Error('UNREACHABLE');
};

const main = async () => {
  const { envPath, snapshotDir: outDir } = resolveSnapshotPaths(import.meta.url);
  loadEnvFileIfPresent(envPath);

  if (process.env.CHECK_KILL_NAFDAC_FOOD === '1') {
    console.error('CHECK_KILL_NAFDAC_FOOD is set. Stopping.');
    process.exit(1);
  }
  const userAgent = (process.env.NAFDAC_USER_AGENT ?? '').trim();
  if (!userAgent) {
    console.error('NAFDAC_USER_AGENT is not set in the environment or apps/web/.env. Set it before running this snapshot.');
    process.exit(1);
  }

  const force = process.argv.includes('--force');
  if (!force && fs.existsSync(outDir)) {
    const recentDate = findRecentSnapshotDate(fs.readdirSync(outDir), 'food');
    if (recentDate) {
      console.log(`Recent food snapshot exists (${recentDate}). Pass --force to rerun.`);
      process.exit(0);
    }
  }

  const lock = acquireSnapshotLock(outDir, 'food');
  if (!lock.acquired) {
    console.error('Food snapshot lock is active. Exiting without request.');
    process.exit(1);
  }

  console.log(`User-Agent name: ${extractUserAgentName(userAgent)}`);

  try {
    const html = await fetchWithTimeoutRetry(PAGE_URL, userAgent, false);
    const endpoint = extractNinjaTableEndpoint(html, TABLE_ID);
    if (!endpoint) {
      const scriptCount = (html.match(/<script\b/gi) ?? []).length;
      console.error(`Could not find Ninja Tables URL or nonce for table_id=${TABLE_ID}. Scripts seen: ${scriptCount}`);
      process.exit(1);
    }

    await sleep(MIN_DELAY_MS);
    const raw = await fetchWithTimeoutRetry(endpoint.url, userAgent, true);
    const parsed = parseFoodResponse(raw);
    if (parsed.fieldNames.length > 0) {
      console.log('Food database field names:', parsed.fieldNames);
    }

    const fetchedAt = new Date().toISOString();
    const datePart = fetchedAt.slice(0, 10);
    const dataPath = path.join(outDir, `food-${datePart}.json`);
    const metaPath = path.join(outDir, `food-${datePart}.meta.json`);
    const dataTmp = `${dataPath}.tmp`;
    const metaTmp = `${metaPath}.tmp`;
    const meta = buildFoodMeta({ fetchedAt, rows: parsed.rows, requestCount: 2 });

    fs.writeFileSync(dataTmp, JSON.stringify(parsed.rows, null, 2), 'utf8');
    fs.renameSync(dataTmp, dataPath);

    const sha256 = await fingerprintFile(dataPath);
    fs.writeFileSync(metaTmp, JSON.stringify({ ...meta, sha256 }, null, 2), 'utf8');
    fs.renameSync(metaTmp, metaPath);

    appendLedgerLine(outDir, {
      ranAt: fetchedAt,
      source: 'food',
      file: path.basename(dataPath),
      rows: parsed.rows.length,
      statusCounts: {},
      userAgentName: extractUserAgentName(userAgent),
      sha256,
    });
    console.log(`Saved ${parsed.rows.length} rows to ${dataPath}`);
  } finally {
    releaseSnapshotLock(lock.lockPath);
  }
};

main().catch((error) => {
  console.error(error instanceof Error ? error.name : 'SNAPSHOT_FAILED');
  process.exit(1);
});
