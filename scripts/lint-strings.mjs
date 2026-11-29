import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const words = JSON.parse(fs.readFileSync(path.join(root, 'packages/shared/src/banned-words.json'), 'utf8'));
const pattern = new RegExp(`\\b(?:${words.join('|')})\\b`, 'i');
const roots = ['apps/mobile/src', 'apps/web/src', 'packages/shared/src'];
const skipped = new Set(['packages/shared/src/banned-words.ts', 'packages/shared/src/strings.test.ts']);
const stringPattern = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;

const walk = (dir) => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(absolute);
    return /\.(ts|tsx)$/.test(entry.name) ? [absolute] : [];
  });
};

const hits = [];
for (const sourceRoot of roots) {
  for (const file of walk(path.join(root, sourceRoot))) {
    const relative = path.relative(root, file).replaceAll('\\', '/');
    if (skipped.has(relative)) continue;
    const source = fs
      .readFileSync(file, 'utf8')
      .replace(/quoteFromRegulator\s*\([^)]*\)/g, "''");
    source.split(/\r?\n/).forEach((line, index) => {
      if (line.includes('string-lint-ignore') || /^\s*import\b/.test(line) || /require\s*\(/.test(line)) return;
      for (const quoted of line.match(stringPattern) ?? []) {
        const value = quoted.slice(1, -1);
        if (!value || value.includes('${') || !pattern.test(value)) continue;
        hits.push(`${relative}:${index + 1} ${value}`);
      }
    });
  }
}

if (hits.length > 0) {
  console.error('Static text check failed. Remove the listed words from user-facing text or move regulator text into quoteFromRegulator.');
  for (const hit of hits) console.error(`  ${hit}`);
  process.exit(1);
}

console.log('Static text check passed.');
