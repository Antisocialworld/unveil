import { purgeExpired } from './purge';

const run = async () => {
  const summary = await purgeExpired(new Date());
  console.log(JSON.stringify(summary));
};

void run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Purge failed.');
  process.exitCode = 1;
});
