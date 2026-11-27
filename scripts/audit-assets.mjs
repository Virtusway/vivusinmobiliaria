/** Audit the built asset graph; --prune deletes only unreachable public/wp-content files. */
import { glob, readFile, stat, unlink } from 'node:fs/promises';
import path from 'node:path';

const dist = path.resolve('dist');
const visited = new Set();
const queue = [];
for await (const file of glob('dist/**/*.html')) queue.push(path.resolve(file));
if (!queue.length) throw new Error('Build the site before auditing assets.');

function enqueue(reference, parent) {
  if (!reference || /^(?:data:|https?:|\/\/|#|mailto:|tel:)/.test(reference)) return;
  const clean = decodeURI(reference.split(/[?#]/)[0]);
  const file = clean.startsWith('/')
    ? path.join(dist, clean)
    : path.resolve(path.dirname(parent), clean);
  if (file.startsWith(`${dist}/`)) queue.push(file);
}

while (queue.length) {
  const file = queue.pop();
  if (visited.has(file)) continue;
  visited.add(file);
  let content;
  try {
    if (!(await stat(file)).isFile()) continue;
    if (!/\.(html|css|js|mjs|json|webmanifest)$/.test(file)) continue;
    content = await readFile(file, 'utf8');
  } catch {
    continue;
  } // The migration audit reports missing URLs and page links.
  for (const match of content.matchAll(/(?:src|href|data-lottie)="([^"<>]+)"/g))
    enqueue(match[1], file);
  for (const match of content.matchAll(/srcset="([^"]+)"/g)) {
    for (const item of match[1].split(',')) enqueue(item.trim().split(/\s+/)[0], file);
  }
  for (const match of content.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)) enqueue(match[1], file);
  if (/\.(js|mjs|json|webmanifest)$/.test(file)) {
    for (const match of content.matchAll(/["']((?:\.?\.?\/)[^"'<>\s]+)["']/g))
      enqueue(match[1], file);
  }
}

const unused = [];
let bytes = 0;
for await (const file of glob('public/wp-content/**/*')) {
  if (!(await stat(file)).isFile()) continue;
  if (!visited.has(path.resolve('dist', path.relative('public', file)))) {
    unused.push(file);
    bytes += (await stat(file)).size;
  }
}
console.info(`${unused.length} unused public assets (${(bytes / 1024 / 1024).toFixed(2)} MiB).`);
if (process.argv.includes('--prune')) {
  for (const file of unused) await unlink(file);
  console.info('Pruned unreachable public/wp-content assets. Rebuild and rerun both audits.');
} else {
  for (const file of unused) console.info(file);
  if (unused.length) process.exitCode = 1;
}
