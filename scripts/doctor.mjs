import fs from 'node:fs';
import net from 'node:net';
import { ENV_VARS, detectLan, envPaths, isSet, readEnvFile } from './env-helpers.mjs';

let fixCount = 0;
const ok = (label) => console.log(`OK   ${label}`);
const fix = (label) => {
  fixCount += 1;
  console.log(`FIX  ${label}`);
};

const [major, minor] = process.versions.node.split('.').map(Number);
if (major > 22 || (major === 22 && minor >= 13)) ok(`Node ${process.versions.node} is 22.13 or newer`);
else fix(`Node ${process.versions.node} is below 22.13.0; install Node 22.13.0 or newer`);

for (const app of ['web', 'mobile']) {
  const relative = app === 'web' ? 'apps/web/.env' : 'apps/mobile/.env';
  if (fs.existsSync(envPaths[app])) ok(`${relative} exists`);
  else fix(`${relative} is missing; run npm run setup`);
}

const webValues = readEnvFile(envPaths.web);
const mobileValues = readEnvFile(envPaths.mobile);
const valuesByApp = { web: webValues, mobile: mobileValues };
const databaseIsSet = isSet(webValues, 'DATABASE_URL');

if (databaseIsSet) ok('DATABASE_URL is set');
else fix('DATABASE_URL is not set; paste a Postgres connection string into apps/web/.env');

const missing = ENV_VARS.filter(
  (item) => item.required && item.name !== 'DATABASE_URL' && !isSet(valuesByApp[item.app], item.name),
).map((item) => item.name);
if (missing.length === 0) ok('Other required values are set');
else fix(`Other required values are not set: ${missing.join(', ')}`);

const generatedPaths = [
  'node_modules/.prisma/client/index.js',
  'node_modules/.prisma/client/default.js',
  'apps/web/node_modules/.prisma/client/index.js',
  'apps/web/node_modules/.prisma/client/default.js',
];
const prismaGenerated = generatedPaths.some((relative) => fs.existsSync(relative));
if (prismaGenerated) ok('Prisma client is generated');
else fix('Prisma client is not generated; run npm run db:generate');

const portFree = await new Promise((resolve) => {
  const server = net.createServer();
  server.once('error', () => resolve(false));
  server.listen(3000, '0.0.0.0', () => server.close(() => resolve(true)));
});
if (portFree) ok('Port 3000 is free');
else fix('Port 3000 is in use; stop the other app or use the running server');

const lan = detectLan();
if (lan.url) {
  ok(`Detected LAN URL: ${lan.url}`);
  if (isSet(webValues, 'PUBLIC_BASE_URL') && webValues.PUBLIC_BASE_URL !== lan.url) {
    fix('PUBLIC_BASE_URL does not match the detected LAN URL; run npm run setup');
  }
  if (isSet(mobileValues, 'EXPO_PUBLIC_API_URL') && mobileValues.EXPO_PUBLIC_API_URL !== lan.url) {
    fix('EXPO_PUBLIC_API_URL does not match the detected LAN URL; run npm run setup');
  }
} else {
  fix('No non-virtual LAN IPv4 address was found; check the PC network connection');
}

if (databaseIsSet && prismaGenerated) {
  process.env.DATABASE_URL = webValues.DATABASE_URL;
  let client;
  try {
    const { PrismaClient } = await import('@prisma/client');
    client = new PrismaClient();
    await client.$queryRaw`SELECT 1`;
    ok('Database connection (SELECT 1)');
  } catch (error) {
    const name = error instanceof Error ? error.constructor.name : 'Error';
    const code = typeof error?.code === 'string' ? error.code : null;
    if (code === 'P2021' || code === 'P2022') fix('Database tables are missing; run npm run db:migrate');
    else fix(`Database connection failed: ${name}${code ? ` (${code})` : ''}`);
  } finally {
    if (client) await client.$disconnect();
  }
} else if (databaseIsSet) {
  fix('Database check skipped; run npm run db:generate first');
}

const baseUrl = isSet(webValues, 'PUBLIC_BASE_URL') ? webValues.PUBLIC_BASE_URL : lan.url ?? '<PUBLIC_BASE_URL>';
console.log('');
console.log('Next commands:');
console.log('1. npm run db:generate');
console.log('2. npm run db:migrate');
console.log('3. Terminal 1: npm run dev:web   |   Terminal 2: npm run dev:mobile');
console.log(`Phone test: open ${baseUrl}/api/health in the phone browser and expect {"ok":true}`);
console.log(`Fixes listed: ${fixCount}`);
