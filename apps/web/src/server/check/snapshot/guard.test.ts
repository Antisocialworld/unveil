import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { acquireSnapshotLock, findRecentSnapshotDate, hasNonZeroSnapshotRows, releaseSnapshotLock } from './guard.mjs';

const tempDirs: string[] = [];

const makeTempDir = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unveil-guard-'));
  tempDirs.push(dir);
  return dir;
};

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('findRecentSnapshotDate', () => {
  const now = new Date('2026-12-08T10:00:00.000Z');

  it('returns the date when a final snapshot exists within the last 7 days', () => {
    expect(findRecentSnapshotDate(['greenbook-2026-12-08.json'], 'greenbook', now)).toBe('2026-12-08');
    expect(findRecentSnapshotDate(['greenbook-2026-12-02.json'], 'greenbook', now)).toBe('2026-12-02');
  });

  it('returns null when the latest snapshot is 7 or more days old', () => {
    expect(findRecentSnapshotDate(['greenbook-2026-12-01.json'], 'greenbook', now)).toBeNull();
    expect(findRecentSnapshotDate(['greenbook-2026-11-20.json'], 'greenbook', now)).toBeNull();
  });

  it('ignores meta, tmp, lock and other-source files', () => {
    expect(
      findRecentSnapshotDate(
        [
          'greenbook-2026-12-07.meta.json',
          'greenbook-2026-12-07.json.tmp',
          '.greenbook.lock',
          'food-2026-12-07.json',
        ],
        'greenbook',
        now,
      ),
    ).toBeNull();
  });

  it('picks the most recent date when multiple snapshots exist', () => {
    expect(
      findRecentSnapshotDate(['food-2026-12-02.json', 'food-2026-12-06.json'], 'food', now),
    ).toBe('2026-12-06');
  });

  it('ignores snapshots whose meta has rowCount 0', () => {
    const dir = makeTempDir();
    fs.writeFileSync(path.join(dir, 'greenbook-2026-12-08.json'), '[]', 'utf8');
    fs.writeFileSync(path.join(dir, 'greenbook-2026-12-08.meta.json'), JSON.stringify({ rowCount: 0 }), 'utf8');

    expect(hasNonZeroSnapshotRows(dir, 'greenbook', '2026-12-08')).toBe(false);
    expect(
      findRecentSnapshotDate(
        ['greenbook-2026-12-08.json'],
        'greenbook',
        now,
        7,
        (datePart) => hasNonZeroSnapshotRows(dir, 'greenbook', datePart),
      ),
    ).toBeNull();
  });
});

describe('acquireSnapshotLock and releaseSnapshotLock', () => {
  it('refuses a lock younger than 30 minutes', () => {
    const dir = makeTempDir();
    const t0 = new Date();
    const first = acquireSnapshotLock(dir, 'greenbook', t0);
    expect(first.acquired).toBe(true);
    expect(fs.existsSync(first.lockPath)).toBe(true);

    const tenMinutesLater = new Date(t0.getTime() + 10 * 60 * 1000);
    const second = acquireSnapshotLock(dir, 'greenbook', tenMinutesLater);
    expect(second.acquired).toBe(false);
  });

  it('replaces a lock older than 30 minutes', () => {
    const dir = makeTempDir();
    const t0 = new Date();
    const first = acquireSnapshotLock(dir, 'food', t0);
    expect(first.acquired).toBe(true);

    const thirtyOneMinutesLater = new Date(t0.getTime() + 31 * 60 * 1000);
    const second = acquireSnapshotLock(dir, 'food', thirtyOneMinutesLater);
    expect(second.acquired).toBe(true);
    expect(fs.existsSync(second.lockPath)).toBe(true);
  });

  it('removes the lock on release so a new lock can be acquired', () => {
    const dir = makeTempDir();
    const t0 = new Date();
    const first = acquireSnapshotLock(dir, 'greenbook', t0);
    expect(first.acquired).toBe(true);

    releaseSnapshotLock(first.lockPath);
    expect(fs.existsSync(first.lockPath)).toBe(false);

    const second = acquireSnapshotLock(dir, 'greenbook', t0);
    expect(second.acquired).toBe(true);
  });
});
