/** @type {readonly string[]} */
export const GREENBOOK_ALLOWED_FIELDS = [
  'product_id',
  'product_name',
  'NAFDAC',
  'form_name',
  'strength',
  'applicant_name',
  'approval_date',
  'expiry_date',
  'status',
  'category_name',
];

/**
 * @typedef {{
 *   product_id: string | number | null,
 *   product_name: string | null,
 *   NAFDAC: string | null,
 *   form_name: string | null,
 *   strength: string | null,
 *   applicant_name: string | null,
 *   approval_date: string | null,
 *   expiry_date: string | null,
 *   status: string | null,
 *   category_name: string | null,
 * }} GreenbookSnapshotRow
 */

/**
 * @typedef {{
 *   fetchedAt: string,
 *   rowCount: number,
 *   recordsTotal: number,
 *   countsByCategory: Record<string, number>,
 *   countsByStatus: Record<string, number>,
 *   sharedNumberCount: number,
 *   requestCount: number,
 * }} GreenbookSnapshotMeta
 */

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_PATTERN = /(?:\+\d[\d\s()-]{6,}\d|\b0\d{9,10}\b|\b0\d{2,4}[\s.-]\d{3,4}[\s.-]\d{3,4}\b)/;

/** @param {string} value */
export const stripTrailingMarks = (value) => value.replace(/(?:\s+|##|\*\*|_|\$2)+$/g, '').trim();

/** @param {string} value */
export const isContactLike = (value) => EMAIL_PATTERN.test(value) || PHONE_PATTERN.test(value);

/**
 * @param {unknown} value
 * @returns {string | null}
 */
export const scrubContactLikeString = (value) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || isContactLike(trimmed)) return null;
  return trimmed;
};

/**
 * @param {Record<string, unknown>} rawRow
 * @returns {GreenbookSnapshotRow}
 */
export const sanitizeGreenbookRow = (rawRow) => {
  const rawName = scrubContactLikeString(rawRow.product_name);
  const rawId = rawRow.product_id;
  const productId =
    typeof rawId === 'number' && Number.isFinite(rawId)
      ? rawId
      : scrubContactLikeString(rawId);

  return {
    product_id: productId,
    product_name: rawName ? stripTrailingMarks(rawName) : null,
    NAFDAC: scrubContactLikeString(rawRow.NAFDAC),
    form_name: scrubContactLikeString(rawRow.form_name),
    strength: scrubContactLikeString(rawRow.strength),
    applicant_name: scrubContactLikeString(rawRow.applicant_name),
    approval_date: scrubContactLikeString(rawRow.approval_date),
    expiry_date: scrubContactLikeString(rawRow.expiry_date),
    status: scrubContactLikeString(rawRow.status),
    category_name: scrubContactLikeString(rawRow.category_name),
  };
};

/** @param {string} number */
const tidyNumberKey = (number) =>
  number
    .trim()
    .toUpperCase()
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s*/g, '-');

/**
 * @param {unknown} raw
 * @returns {{
 *   recordsTotal: number,
 *   recordsFiltered: number,
 *   rows: GreenbookSnapshotRow[],
 *   fieldNames: string[],
 * }}
 */
export const parseGreenbookPage = (raw) => {
  if (!raw || typeof raw !== 'object') throw new Error('INVALID_PAGE_SHAPE');
  const obj = /** @type {Record<string, unknown>} */ (raw);
  if (
    typeof obj.recordsTotal !== 'number' ||
    !Number.isInteger(obj.recordsTotal) ||
    obj.recordsTotal < 0 ||
    typeof obj.recordsFiltered !== 'number' ||
    !Number.isInteger(obj.recordsFiltered) ||
    obj.recordsFiltered < 0 ||
    !Array.isArray(obj.data)
  ) {
    throw new Error('INVALID_PAGE_SHAPE');
  }

  const data = obj.data.filter((item) => Boolean(item && typeof item === 'object' && !Array.isArray(item)));
  const first = data[0];
  const fieldNames = first ? Object.keys(first) : [];
  return {
    recordsTotal: obj.recordsTotal,
    recordsFiltered: obj.recordsFiltered,
    rows: data.map((row) => sanitizeGreenbookRow(/** @type {Record<string, unknown>} */ (row))),
    fieldNames,
  };
};

/**
 * @param {number} collectedCount
 * @param {number} recordsTotal
 * @param {number} [recordsFiltered]
 * @returns {boolean}
 */
export const verifyGreenbookIntegrity = (collectedCount, recordsTotal, recordsFiltered) => {
  if (recordsTotal > 0 && collectedCount === 0) return false;
  return collectedCount === recordsTotal || (recordsFiltered !== undefined && collectedCount === recordsFiltered);
};

/**
 * @param {{
 *   fetchedAt: string,
 *   rows: readonly GreenbookSnapshotRow[],
 *   recordsTotal: number,
 *   requestCount: number,
 * }} input
 * @returns {GreenbookSnapshotMeta}
 */
export const buildGreenbookMeta = (input) => {
  /** @type {Record<string, number>} */
  const countsByCategory = {};
  /** @type {Record<string, number>} */
  const countsByStatus = {};
  /** @type {Map<string, number>} */
  const numberCounts = new Map();

  for (const row of input.rows) {
    const category = row.category_name ?? 'unknown';
    countsByCategory[category] = (countsByCategory[category] ?? 0) + 1;

    const status = row.status ?? 'unknown';
    countsByStatus[status] = (countsByStatus[status] ?? 0) + 1;

    if (row.NAFDAC) {
      const tidied = tidyNumberKey(row.NAFDAC);
      numberCounts.set(tidied, (numberCounts.get(tidied) ?? 0) + 1);
    }
  }

  let sharedNumberCount = 0;
  for (const count of numberCounts.values()) {
    if (count > 1) sharedNumberCount += 1;
  }

  return {
    fetchedAt: input.fetchedAt,
    rowCount: input.rows.length,
    recordsTotal: input.recordsTotal,
    countsByCategory,
    countsByStatus,
    sharedNumberCount,
    requestCount: input.requestCount,
  };
};
