import fs from 'node:fs';
import path from 'node:path';
import {
  buildGreenbookMeta,
  parseGreenbookPage,
  verifyGreenbookIntegrity,
} from '../apps/web/src/server/check/snapshot/greenbook.mjs';
import {
  acquireSnapshotLock,
  findRecentSnapshotDate,
  hasNonZeroSnapshotRows,
  releaseSnapshotLock,
} from '../apps/web/src/server/check/snapshot/guard.mjs';
import { fingerprintFile } from '../apps/web/src/server/check/snapshot/fingerprint.mjs';
import { appendLedgerLine, extractUserAgentName } from '../apps/web/src/server/check/snapshot/ledger.mjs';
import { loadEnvFileIfPresent, resolveSnapshotPaths } from '../apps/web/src/server/check/snapshot/env.mjs';

const PAGE_LENGTH = 1000;
const MIN_DELAY_MS = 1500;
const TIMEOUT_MS = 30_000;
const MAX_REQUESTS = 40;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const buildUrl = (start) => {
  const url = new URL('https://greenbook.nafdac.gov.ng/');
  url.searchParams.set('draw', '1');
  url.searchParams.set('columns[5][data]', 'NAFDAC');
  url.searchParams.set('columns[5][name]', 'NAFDAC');
  url.searchParams.set('columns[5][searchable]', 'true');
  url.searchParams.set('columns[5][orderable]', 'true');
  url.searchParams.set('columns[5][search][value]', '');
  url.searchParams.set('columns[5][search][regex]', 'false');
  url.searchParams.set('order[0][column]', '0');
  url.searchParams.set('order[0][dir]', 'asc');
  url.searchParams.set('start', String(start));
  url.searchParams.set('length', String(PAGE_LENGTH));
  url.searchParams.set('search[value]', '');
  url.searchParams.set('search[regex]', 'false');
  return url.toString();
};

const fetchJsonWithTimeoutRetry = async (url, userAgent) => {
  let attempt = 0;
  while (attempt < 2) {
    attempt += 1;
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'User-Agent': userAgent,
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.status === 403 || res.status === 429) {
        throw new Error(`HTTP_${res.status}_STOP`);
      }
      if (!res.ok) {
        throw new Error(`HTTP_${res.status}`);
      }
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.toLowerCase().includes('json')) {
        throw new Error('NON_JSON_RESPONSE');
      }
      return await res.json();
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

  if (process.env.CHECK_KILL_GREENBOOK === '1') {
    console.error('CHECK_KILL_GREENBOOK is set. Stopping.');
    process.exit(1);
  }
  const userAgent = (process.env.NAFDAC_USER_AGENT ?? '').trim();
  if (!userAgent) {
    console.error('NAFDAC_USER_AGENT is not set in the environment or apps/web/.env. Set it before running this snapshot.');
    process.exit(1);
  }

  const force = process.argv.includes('--force');
  if (!force && fs.existsSync(outDir)) {
    const recentDate = findRecentSnapshotDate(
      fs.readdirSync(outDir),
      'greenbook',
      new Date(),
      7,
      (datePart) => hasNonZeroSnapshotRows(outDir, 'greenbook', datePart),
    );
    if (recentDate) {
      console.log(`Recent greenbook snapshot exists (${recentDate}). Pass --force to rerun.`);
      process.exit(0);
    }
  }

  const lock = acquireSnapshotLock(outDir, 'greenbook');
  if (!lock.acquired) {
    console.error('Greenbook snapshot lock is active. Exiting without request.');
    process.exit(1);
  }

  console.log(`User-Agent name: ${extractUserAgentName(userAgent)}`);

  try {
    const rows = [];
    let start = 0;
    let requestCount = 0;
    let recordsTotal = 0;
    let recordsFiltered = 0;

    while (requestCount < MAX_REQUESTS) {
      if (requestCount > 0) await sleep(MIN_DELAY_MS);
      requestCount += 1;
      const rawPage = await fetchJsonWithTimeoutRetry(buildUrl(start), userAgent);
      const page = parseGreenbookPage(rawPage);
      recordsTotal = page.recordsTotal;
      recordsFiltered = page.recordsFiltered;

      if (requestCount === 1 && page.fieldNames.length > 0) {
        console.log('Greenbook field names:', page.fieldNames);
      }

      rows.push(...page.rows);

      if (page.rows.length === 0 || rows.length >= recordsFiltered || rows.length >= recordsTotal) {
        break;
      }
      start += page.rows.length;
    }

    if (!verifyGreenbookIntegrity(rows.length, recordsTotal, recordsFiltered)) {
      console.error(`Integrity check failed: collected=${rows.length}, recordsTotal=${recordsTotal}, recordsFiltered=${recordsFiltered}`);
      appendLedgerLine(outDir, {
        ranAt: new Date().toISOString(),
        source: 'greenbook',
        file: '',
        rows: rows.length,
        statusCounts: {},
        userAgentName: extractUserAgentName(userAgent),
        sha256: '',
        status: 'failed',
        error: 'INTEGRITY_CHECK_FAILED',
      });
      process.exit(1);
    }

    const fetchedAt = new Date().toISOString();
    const datePart = fetchedAt.slice(0, 10);
    const dataPath = path.join(outDir, `greenbook-${datePart}.json`);
    const metaPath = path.join(outDir, `greenbook-${datePart}.meta.json`);
    const dataTmp = `${dataPath}.tmp`;
    const metaTmp = `${metaPath}.tmp`;
    const meta = buildGreenbookMeta({ fetchedAt, rows, recordsTotal, requestCount });

    fs.writeFileSync(dataTmp, JSON.stringify(rows, null, 2), 'utf8');
    fs.renameSync(dataTmp, dataPath);

    const sha256 = await fingerprintFile(dataPath);
    fs.writeFileSync(metaTmp, JSON.stringify({ ...meta, sha256 }, null, 2), 'utf8');
    fs.renameSync(metaTmp, metaPath);

    appendLedgerLine(outDir, {
      ranAt: fetchedAt,
      source: 'greenbook',
      file: path.basename(dataPath),
      rows: rows.length,
      statusCounts: meta.countsByStatus,
      userAgentName: extractUserAgentName(userAgent),
      sha256,
    });
    console.log(`Saved ${rows.length} rows to ${dataPath}`);
  } finally {
    releaseSnapshotLock(lock.lockPath);
  }
};

main().catch((error) => {
  console.error(error instanceof Error ? error.name : 'SNAPSHOT_FAILED');
  process.exit(1);
});
