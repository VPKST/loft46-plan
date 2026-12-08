import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

// The public bundle contains seller thumbnails. The private room album is generated separately.
const release = 'https://github.com/VPKST/loft46-plan/releases/download/loft46-studio-v2.9';
const expectedHash = '633f699a0df9e196bdf701202c81c27200487ec69b284c8e5411e2e3a427a15e';
const archiveName = 'product-photos.json.gz';
const cacheDir = 'node_modules/.cache/loft46';
const catalogDir = 'dist/products';
const cacheFile = join(cacheDir, expectedHash + '.json.gz');

function verified(bytes) {
  return createHash('sha256').update(bytes).digest('hex') === expectedHash;
}

async function loadArchive() {
  const localFile = process.env.LOFT_PRODUCT_PHOTOS_ARCHIVE;
  if (localFile) {
    const bytes = await readFile(localFile);
    if (!verified(bytes)) throw new Error('Invalid product photo archive checksum');
    return bytes;
  }

  try {
    const cached = await readFile(cacheFile);
    if (verified(cached)) return cached;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const response = await fetch(release + '/' + archiveName, { signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error('Product photo archive HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!verified(bytes)) throw new Error('Invalid product photo archive checksum');
  await mkdir(cacheDir, { recursive: true });
  await writeFile(cacheFile, bytes);
  return bytes;
}

async function installPhotos() {
  const archive = JSON.parse(gunzipSync(await loadArchive()).toString('utf8'));
  const catalog = JSON.parse(await readFile(join(catalogDir, 'catalog.json'), 'utf8'));
  await mkdir(join(catalogDir, 'photos'), { recursive: true });
  let count = 0;
  for (const product of catalog.products) {
    for (const pic of product.pics) {
      if (!/^photos\/[a-z0-9-]+\.webp$/.test(pic.preview) || !archive[pic.preview]) {
        throw new Error('Missing product photo for ' + product.id);
      }
      const bytes = Buffer.from(archive[pic.preview], 'base64');
      await writeFile(join(catalogDir, pic.preview), bytes);
      count++;
    }
  }
  console.info('Installed ' + count + ' verified product photographs.');
}

try {
  await installPhotos();
} catch (error) {
  if (process.env.CI || process.env.LOFT_PRODUCT_PHOTOS_ARCHIVE) throw error;
  // A fresh checkout can still be built offline; the catalog also has original seller URLs.
  console.warn('Product previews will use seller URLs. ' + error.message);
}
