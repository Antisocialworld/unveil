import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { fingerprintFile, sameFingerprint } from './fingerprint.mjs';

const tempDirs: string[] = [];

const makeTempDir = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unveil-fp-'));
  tempDirs.push(dir);
  return dir;
};

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('fingerprintFile and sameFingerprint', () => {
  it('computes a 64-char hex sha256 and matches it with sameFingerprint', async () => {
    const dir = makeTempDir();
    const file = path.join(dir, 'sample.json');
    fs.writeFileSync(file, '[{"product_name":"Sample"}]', 'utf8');

    const hex = await fingerprintFile(file);
    expect(hex).toMatch(/^[a-f0-9]{64}$/);
    expect(await sameFingerprint(file, hex)).toBe(true);
    expect(await sameFingerprint(file, hex.toUpperCase())).toBe(true);
    expect(await sameFingerprint(file, '0'.repeat(64))).toBe(false);
  });
});
