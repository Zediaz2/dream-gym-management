import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const MAX_GZIP_BYTES = 300 * 1024; // ~300 KB budget from AGENTS.md
const ASSETS_DIR = join(process.cwd(), 'dist', 'assets');

let files;
try {
  files = readdirSync(ASSETS_DIR);
} catch {
  console.error(`Missing build output at ${ASSETS_DIR}. Run "npm run build" first.`);
  process.exit(1);
}

let totalRaw = 0;
let totalGzip = 0;

for (const name of files) {
  if (!name.endsWith('.js') && !name.endsWith('.css')) continue;
  const fullPath = join(ASSETS_DIR, name);
  if (!statSync(fullPath).isFile()) continue;

  const content = readFileSync(fullPath);
  const gzipped = gzipSync(content, { level: 9 });
  totalRaw += content.length;
  totalGzip += gzipped.length;

  console.log(
    `  ${name}: ${(content.length / 1024).toFixed(2)} KB raw / ${(gzipped.length / 1024).toFixed(2)} KB gzip`,
  );
}

console.log(
  `Total JS+CSS: ${(totalRaw / 1024).toFixed(2)} KB raw / ${(totalGzip / 1024).toFixed(2)} KB gzip (budget: ${(MAX_GZIP_BYTES / 1024).toFixed(0)} KB)`,
);

if (totalGzip > MAX_GZIP_BYTES) {
  console.error(`FAIL: Gzipped bundle (${totalGzip} B) exceeds budget (${MAX_GZIP_BYTES} B).`);
  process.exit(1);
}

console.log('PASS: Bundle is within the 300 KB gzipped performance budget.');
