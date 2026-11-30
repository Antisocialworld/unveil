import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const root = process.cwd();

export const envPaths = {
  web: path.join(root, 'apps/web/.env'),
  mobile: path.join(root, 'apps/mobile/.env'),
};

export const templatePaths = {
  web: path.join(root, 'apps/web/.env.example'),
  mobile: path.join(root, 'apps/mobile/.env.example'),
};

export const ENV_VARS = [
  { name: 'DATABASE_URL', app: 'web', secret: true, required: true },
  { name: 'MIN_AGE', app: 'web', secret: false, required: true },
  { name: 'MAIL_MODE', app: 'web', secret: false, required: true },
  { name: 'MAIL_FROM', app: 'web', secret: false, required: true },
  { name: 'SUPPORT_EMAIL', app: 'web', secret: false, required: true },
  { name: 'NODE_ENV', app: 'web', secret: false, required: false, managed: true },
  { name: 'PUBLIC_BASE_URL', app: 'web', secret: false, required: true, lan: true },
  { name: 'FLUTTERWAVE_PUBLIC_KEY', app: 'web', secret: true, required: false, commented: true },
  { name: 'FLUTTERWAVE_SECRET_KEY', app: 'web', secret: true, required: false, commented: true },
  { name: 'FLUTTERWAVE_SECRET_HASH', app: 'web', secret: true, required: false, commented: true },
  { name: 'EXPO_PUBLIC_API_URL', app: 'mobile', secret: false, required: true, lan: true },
];

export const DEV_VALUES = {
  MIN_AGE: '18',
  MAIL_MODE: 'dev',
  MAIL_FROM: 'dev-mail@unveil.invalid',
  SUPPORT_EMAIL: 'dev-support@unveil.invalid',
};

const VIRTUAL_ADAPTER = /vEthernet|WSL|VirtualBox|VMware|Loopback/i;
const LAN_KEYS = new Set(ENV_VARS.filter((item) => item.lan).map((item) => item.name));

const addressRank = (address) => {
  if (/^192\.168\./.test(address)) return 0;
  if (/^10\./.test(address)) return 1;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(address)) return 2;
  return 3;
};

export const detectLan = () => {
  const candidates = [];
  for (const [adapter, infos] of Object.entries(os.networkInterfaces())) {
    if (VIRTUAL_ADAPTER.test(adapter)) continue;
    for (const info of infos ?? []) {
      if (info.family !== 'IPv4' || info.internal) continue;
      const address = String(info.address);
      if (address.startsWith('127.')) continue;
      candidates.push({ adapter, address, rank: addressRank(address) });
    }
  }
  candidates.sort((a, b) => a.rank - b.rank || a.address.localeCompare(b.address));
  const chosen = candidates[0];
  return {
    url: chosen ? `http://${chosen.address}:3000` : null,
    chosen,
    others: candidates.slice(1),
    fallback: chosen ? chosen.rank === 3 : false,
  };
};

export const parseEnv = (source) => {
  const values = {};
  for (const line of source.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const splitAt = line.indexOf('=');
    if (splitAt < 0) continue;
    const name = line.slice(0, splitAt).trim();
    if (!/^[A-Z][A-Z0-9_]*$/.test(name)) continue;
    values[name] = line.slice(splitAt + 1).trim();
  }
  return values;
};

export const readEnvFile = (filePath) => (fs.existsSync(filePath) ? parseEnv(fs.readFileSync(filePath, 'utf8')) : {});

export const isSet = (values, name) => typeof values[name] === 'string' && values[name].trim() !== '';

const desiredValue = (name, lanUrl) => {
  if (LAN_KEYS.has(name)) return lanUrl ?? '';
  return DEV_VALUES[name] ?? '';
};

const splitLines = (source) => ({ lines: source.split(/\r?\n/), eol: source.includes('\r\n') ? '\r\n' : '\n', trailing: source.endsWith('\n') });

const joinLines = ({ lines, eol, trailing }) => lines.join(eol) + (trailing ? eol : '');

export const createFromTemplate = (templatePath, targetPath, lanUrl) => {
  if (fs.existsSync(targetPath)) return false;
  const source = fs.readFileSync(templatePath, 'utf8');
  const parts = splitLines(source);
  parts.lines = parts.lines.map((line) => {
    const match = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (!match) return line;
    return `${match[1]}=${desiredValue(match[1], lanUrl)}`;
  });
  fs.writeFileSync(targetPath, joinLines(parts), { flag: 'wx' });
  return true;
};

export const updateLanLines = (filePath, lanUrl) => {
  if (!fs.existsSync(filePath) || !lanUrl) return false;
  const source = fs.readFileSync(filePath, 'utf8');
  const parts = splitLines(source);
  let changed = false;
  parts.lines = parts.lines.map((line) => {
    const match = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
    if (!match || !LAN_KEYS.has(match[1])) return line;
    if (line === `${match[1]}=${lanUrl}`) return line;
    changed = true;
    return `${match[1]}=${lanUrl}`;
  });
  if (changed) fs.writeFileSync(filePath, joinLines(parts));
  return changed;
};
