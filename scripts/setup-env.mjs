import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import {
  ENV_VARS,
  createFromTemplate,
  detectLan,
  envPaths,
  isSet,
  readEnvFile,
  root,
  templatePaths,
  updateLanLines,
} from './env-helpers.mjs';

const lan = detectLan();
if (!lan.url) {
  console.error('FIX: no non-virtual IPv4 address was found. Check the PC network connection, then run npm run setup again.');
  process.exit(1);
}

console.log(`LAN address: ${lan.url}`);
if (lan.fallback) console.log('Note: no private LAN range was found; this is the first non-virtual IPv4 address.');
if (lan.others.length > 0) {
  console.log(`Other IPv4 candidates not used: ${lan.others.map((item) => `${item.address} (${item.adapter})`).join(', ')}`);
}

for (const app of ['web', 'mobile']) {
  if (!fs.existsSync(templatePaths[app])) {
    console.error(`STOP: missing template ${app === 'web' ? 'apps/web/.env.example' : 'apps/mobile/.env.example'}.`);
    process.exit(1);
  }
}

const created = [];
for (const app of ['web', 'mobile']) {
  if (createFromTemplate(templatePaths[app], envPaths[app], lan.url)) {
    created.push(app === 'web' ? 'apps/web/.env' : 'apps/mobile/.env');
  }
}

for (const app of ['web', 'mobile']) {
  const result = spawnSync('git', ['check-ignore', '-v', app === 'web' ? 'apps/web/.env' : 'apps/mobile/.env'], {
    cwd: root,
    encoding: 'utf8',
  });
  process.stdout.write(result.stdout);
  if (result.status !== 0) {
    console.error(`STOP: apps/${app}/.env is not ignored. Add it to .gitignore before filling any value.`);
    process.exit(1);
  }
}

const updated = [];
for (const app of ['web', 'mobile']) {
  if (updateLanLines(envPaths[app], lan.url)) {
    updated.push(app === 'web' ? 'apps/web/.env' : 'apps/mobile/.env');
  }
}

if (created.length > 0) console.log(`Created: ${created.join(', ')}`);
if (updated.length > 0) console.log(`Updated LAN address only: ${updated.join(', ')}`);
if (created.length === 0 && updated.length === 0) console.log('Existing .env files kept. LAN address unchanged.');

const valuesByApp = {
  web: readEnvFile(envPaths.web),
  mobile: readEnvFile(envPaths.mobile),
};
const rows = ENV_VARS.map((item) => [
  item.name,
  item.secret ? 'SECRET' : 'NOT SECRET',
  isSet(valuesByApp[item.app], item.name) ? 'set' : 'not set',
]);
const width = Math.max('NAME'.length, ...rows.map((row) => row[0].length));
console.log('');
console.log(`${'NAME'.padEnd(width)}  CLASS       STATE`);
for (const [name, classification, state] of rows) {
  console.log(`${name.padEnd(width)}  ${classification.padEnd(10)}  ${state}`);
}
console.log('');
console.log('NODE_ENV is managed by Next.js and is not written to .env.');
console.log('FILL ME values stay empty. The phone uses the LAN address above.');
