import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'apps/mobile/assets/logo');
const outputDir = path.join(root, 'apps/mobile/assets/icons');
const size = 1024;
const jobs = [
  ['unveil-icon-full.svg', 'icon.png'],
  ['unveil-icon-foreground.svg', 'adaptive-icon.png'],
  ['unveil-icon-monochrome.svg', 'monochrome-icon.png'],
  ['unveil-icon-full.svg', 'splash.png'],
];

await fs.mkdir(outputDir, { recursive: true });

for (const [source, target] of jobs) {
  const svg = await fs.readFile(path.join(sourceDir, source), 'utf8');
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
    font: { loadSystemFonts: false },
  }).render().asPng();
  await fs.writeFile(path.join(outputDir, target), png);
}

console.log(`Wrote ${jobs.length} PNG files to ${path.relative(root, outputDir)}`);
