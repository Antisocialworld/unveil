import { scrubContactLikeString } from './greenbook.mjs';

/** @type {readonly string[]} */
export const FOOD_ALLOWED_FIELDS = [
  'productname',
  'nafdacnumber',
  'category',
  'subcategory',
  'applicantname',
  'manufacturer',
  'issuedate',
  'expirydate',
  'year',
];

/**
 * @typedef {{
 *   productname: string | null,
 *   nafdacnumber: string | null,
 *   category: string | null,
 *   subcategory: string | null,
 *   applicantname: string | null,
 *   manufacturer: string | null,
 *   issuedate: string | null,
 *   expirydate: string | null,
 *   year: string | null,
 * }} FoodSnapshotRow
 */

/**
 * @typedef {{
 *   fetchedAt: string,
 *   rowCount: number,
 *   countsByCategory: Record<string, number>,
 *   requestCount: number,
 * }} FoodSnapshotMeta
 */

/**
 * @param {unknown} value
 * @returns {string | null}
 */
export const convertDdMmYyyyToIso = (value) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) {
    return null;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
};

/**
 * @param {Record<string, unknown>} rawEntry
 * @returns {FoodSnapshotRow}
 */
export const sanitizeFoodRow = (rawEntry) => {
  const source =
    rawEntry.value && typeof rawEntry.value === 'object' && !Array.isArray(rawEntry.value)
      ? /** @type {Record<string, unknown>} */ (rawEntry.value)
      : rawEntry;

  return {
    productname: scrubContactLikeString(source.productname),
    nafdacnumber: scrubContactLikeString(source.nafdacnumber),
    category: scrubContactLikeString(source.category),
    subcategory: scrubContactLikeString(source.subcategory),
    applicantname: scrubContactLikeString(source.applicantname),
    manufacturer: scrubContactLikeString(source.manufacturer),
    issuedate: convertDdMmYyyyToIso(source.issuedate),
    expirydate: convertDdMmYyyyToIso(source.expirydate),
    year: scrubContactLikeString(source.year),
  };
};

/**
 * @param {unknown} raw
 * @returns {{ rows: FoodSnapshotRow[], fieldNames: string[] }}
 */
export const parseFoodResponse = (raw) => {
  /** @type {unknown[]} */
  let rawRows = [];
  if (Array.isArray(raw)) {
    rawRows = raw;
  } else if (raw && typeof raw === 'object') {
    const obj = /** @type {Record<string, unknown>} */ (raw);
    if (Array.isArray(obj.data)) rawRows = obj.data;
    else rawRows = Object.values(obj);
  } else {
    throw new Error('FOOD_INVALID_RESPONSE');
  }

  const recordRows = rawRows.filter((item) => Boolean(item && typeof item === 'object'));
  const first = /** @type {Record<string, unknown> | undefined} */ (recordRows[0]);
  const firstInner =
    first?.value && typeof first.value === 'object' && !Array.isArray(first.value)
      ? /** @type {Record<string, unknown>} */ (first.value)
      : first;
  const fieldNames = firstInner ? Object.keys(firstInner) : [];

  return {
    rows: recordRows.map((row) => sanitizeFoodRow(/** @type {Record<string, unknown>} */ (row))),
    fieldNames,
  };
};

/**
 * @param {string} html
 * @param {string} [tableId]
 * @returns {{ url: string, nonce: string } | null}
 */
export const extractNinjaTableEndpoint = (html, tableId = '19494') => {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1] ?? '');
  /** @type {string | undefined} */
  let ajaxUrl;
  /** @type {string | undefined} */
  let nonce;

  for (const script of scripts) {
    const urlMatch = /["'](https?:\/\/[^"']*admin-ajax\.php[^"']*|\/wp-admin\/admin-ajax\.php[^"']*)["']/i.exec(script);
    if (urlMatch?.[1]) ajaxUrl = urlMatch[1].replace(/\\\//g, '/');

    const nonceMatch =
      /(?:ninja_tables_public_nonce|_wpnonce|ninja_table_public_nonce)["']?\s*[:=]\s*["']([a-zA-Z0-9]+)["']/i.exec(script) ??
      /data-nonce=["']([a-zA-Z0-9]+)["']/i.exec(script);
    if (nonceMatch?.[1]) nonce = nonceMatch[1];

    const directUrlMatch = new RegExp(`["'](https?:\\/\\/[^"']*table_id=${tableId}[^"']*)["']`, 'i').exec(script);
    if (directUrlMatch?.[1]) {
      const cleaned = directUrlMatch[1].replace(/\\\//g, '/');
      const parsed = new URL(cleaned, 'https://nafdac.gov.ng');
      const foundNonce = parsed.searchParams.get('ninja_tables_public_nonce') ?? parsed.searchParams.get('_wpnonce') ?? nonce;
      if (foundNonce) return { url: parsed.toString(), nonce: foundNonce };
    }
  }

  if (!ajaxUrl || !nonce) return null;
  const resolved = new URL(ajaxUrl, 'https://nafdac.gov.ng');
  resolved.searchParams.set('action', 'wp_ajax_ninja_tables_public_action');
  resolved.searchParams.set('table_id', tableId);
  resolved.searchParams.set('target_action', 'get-all-data');
  resolved.searchParams.set('ninja_tables_public_nonce', nonce);
  return { url: resolved.toString(), nonce };
};

/**
 * @param {{
 *   fetchedAt: string,
 *   rows: readonly FoodSnapshotRow[],
 *   requestCount: number,
 * }} input
 * @returns {FoodSnapshotMeta}
 */
export const buildFoodMeta = (input) => {
  /** @type {Record<string, number>} */
  const countsByCategory = {};
  for (const row of input.rows) {
    const category = row.category ?? 'unknown';
    countsByCategory[category] = (countsByCategory[category] ?? 0) + 1;
  }
  return {
    fetchedAt: input.fetchedAt,
    rowCount: input.rows.length,
    countsByCategory,
    requestCount: input.requestCount,
  };
};
