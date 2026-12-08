/** Render the dimensioned furniture used by the configurator. Run after loft-concepts-models.mjs. */
import * as fs from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { pieces } from '../src/lib/loft/concepts/pieces.ts';

const models = path.resolve('static/loft/concepts/models');
const output = path.resolve('static/loft/concepts/items');
const bundle = await build({
  entryPoints: ['tooling/loft-preview-scene.mjs'], bundle: true, minify: true,
  format: 'iife', platform: 'browser', write: false, logLevel: 'silent'
});
const script = bundle.outputFiles[0].contents;
const allowed = new Set(pieces.filter(p => p.kind !== 'fixture').map(p => p.id));
const names = process.argv.slice(2);
if (names.some(id => !allowed.has(id))) throw new Error('Unknown furnishing');
const products = names.length ? names : [...allowed];
const server = createServer(async (req, res) => {
  try {
    const route = new URL(req.url, 'http://localhost').pathname;
    if (route === '/') return res.end('<!doctype html><title>Furniture previews</title><script defer src="/scene.js"></script>');
    if (route === '/scene.js') { res.setHeader('content-type', 'text/javascript'); return res.end(script); }
    const match = route.match(/^\/model\/([a-z0-9-]+)$/);
    if (!match || !allowed.has(match[1])) { res.writeHead(404); return res.end(); }
    res.setHeader('content-type', 'model/gltf-binary');
    res.end(await fs.readFile(path.join(models, 'lc-' + match[1] + '.glb')));
  } catch { res.writeHead(500); res.end(); }
});
await fs.mkdir(output, { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 440, height: 330 } });
  await page.goto('http://127.0.0.1:' + server.address().port);
  for (const id of products) {
    const image = await page.evaluate(id => window.renderLoftPiece(id), id);
    if (!image.startsWith('data:image/webp;base64,')) throw new Error('Preview encoding failed for ' + id);
    await fs.writeFile(path.join(output, id + '.webp'), Buffer.from(image.split(',')[1], 'base64'));
  }
  console.log(products.length + ' product previews');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
