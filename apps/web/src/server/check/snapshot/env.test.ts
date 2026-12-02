import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { loadEnvFileIfPresent, parseEnvText, resolveSnapshotPaths } from './env.mjs';

const tempDirs: string[] = [];

const makeTempDir = (): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unveil-env-'));
  tempDirs.push(dir);
  return dir;
};

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('snapshot env helpers', () => {
  it('resolves apps/web/.env and apps/web/data/snapshots from script import.meta.url', () => {
    const scriptUrl = pathToFileURL(path.resolve('C:/repo/scripts/snapshot-greenbook.mjs')).href;
    const paths = resolveSnapshotPaths(scriptUrl);
    expect(paths.envPath.replaceAll('\\', '/')).toMatch(/\/repo\/apps\/web\/\.env$/);
    expect(paths.snapshotDir.replaceAll('\\', '/')).toMatch(/\/repo\/apps\/web\/data\/snapshots$/);
  });

  it('parses quoted values and skips comments and blank lines', () => {
    const parsed = parseEnvText(
      [
        '# comment',
        '',
        'NAFDAC_USER_AGENT="unveil app (contact: <public inbox>)"',
        "CHECK_KILL_GREENBOOK='0'",
      ].join('\n'),
    );
    expect(parsed).toEqual({
      NAFDAC_USER_AGENT: 'unveil app (contact: <public inbox>)',
      CHECK_KILL_GREENBOOK: '0',
    });
  });

  it('loads only NAFDAC_USER_AGENT and CHECK_KILL_* without overwriting existing env values', () => {
    const dir = makeTempDir();
    const envPath = path.join(dir, '.env');
    fs.writeFileSync(
      envPath,
      [
        'DATABASE_URL="postgres://ignored"',
        'OTHER_SECRET="ignored-too"',
        'CHECK_KILL_GREENBOOK=0',
        'NAFDAC_USER_AGENT="from-file (contact: <public inbox>)"',
      ].join('\n'),
      'utf8',
    );

    const envA: Record<string, string | undefined> = {};
    loadEnvFileIfPresent(envPath, envA);
    expect(envA.NAFDAC_USER_AGENT).toBe('from-file (contact: <public inbox>)');
    expect(envA.CHECK_KILL_GREENBOOK).toBe('0');
    expect(envA.DATABASE_URL).toBeUndefined();
    expect(envA.OTHER_SECRET).toBeUndefined();

    const envB: Record<string, string | undefined> = { NAFDAC_USER_AGENT: 'from-shell' };
    loadEnvFileIfPresent(envPath, envB);
    expect(envB.NAFDAC_USER_AGENT).toBe('from-shell');
  });
});
