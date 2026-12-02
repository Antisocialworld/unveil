import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { appendLedgerLine, extractUserAgentName } from './ledger.mjs';

const tempDirs: string[] = [];

const makeTempDir = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unveil-ledger-'));
  tempDirs.push(dir);
  return dir;
};

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('appendLedgerLine', () => {
  it('appends one JSON line per run without overwriting earlier lines', () => {
    const dir = makeTempDir();
    const first = {
      ranAt: '2026-12-01T10:00:00.000Z',
      source: 'greenbook',
      file: 'greenbook-2026-12-01.json',
      rows: 100,
      statusCounts: { Active: 95, 'Ongoing Renewal': 5 },
      userAgentName: extractUserAgentName('Unveil/1.0 (privacy@example.test)'),
      sha256: 'a'.repeat(64),
    };
    const second = {
      ranAt: '2026-12-01T10:05:00.000Z',
      source: 'food',
      file: 'food-2026-12-01.json',
      rows: 3000,
      statusCounts: {},
      userAgentName: 'Unveil/1.0',
      sha256: 'b'.repeat(64),
    };

    appendLedgerLine(dir, first);
    appendLedgerLine(dir, second);

    const lines = fs.readFileSync(path.join(dir, 'ledger.jsonl'), 'utf8').trim().split('\n');
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0]!)).toEqual(first);
    expect(JSON.parse(lines[1]!)).toEqual(second);
    expect(first.userAgentName).toBe('Unveil/1.0');
  });

  it('keeps the product name before parentheses and drops any contact', () => {
    expect(extractUserAgentName('unveil app (contact: <public inbox>)')).toBe('unveil app');
    expect(extractUserAgentName('unveil app')).toBe('unveil app');
  });
});
