import { mkdir, readFile, writeFile } from 'node:fs/promises';
const [page, worker, image] = await Promise.all([
  readFile('index.html', 'utf8'), readFile('worker.mjs', 'utf8'), readFile('hero.webp'),
]);
const instruction = page.match(/^const guidance=(.*);$/m)[1];
await mkdir('dist/server', { recursive: true });
await writeFile('dist/server/index.js', [
  'const page = ' + JSON.stringify(page) + ';',
  'const hero = ' + JSON.stringify(image.toString('base64')) + ';',
  'const instructions = ' + instruction + ';',
  worker,
].join('\n'));
