import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const releaseRoot = 'https://github.com/VPKST/loft46-plan/releases/download';
const development = process.argv.includes('--dev');
const root = development ? 'static' : 'dist';
const destination = join(root, 'products');
const cache = 'node_modules/.cache/loft46';

async function download(bundle) {
  function verified(bytes) {
    return createHash('sha256').update(bytes).digest('hex') === bundle.hash;
  }
  const override = process.env[bundle.variable];
  if (override) {
    const bytes = await readFile(override);
    if (!verified(bytes)) throw new Error('Invalid checksum for ' + bundle.name);
    return bytes;
  }

  const cachedPath = join(cache, bundle.hash + '.json.gz');
  try {
    const bytes = await readFile(cachedPath);
    if (verified(bytes)) return bytes;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const url = [releaseRoot, bundle.release, bundle.name].join('/');
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(bundle.name + ' HTTP ' + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!verified(bytes)) throw new Error('Invalid checksum for ' + bundle.name);
  await mkdir(cache, { recursive: true });
  await writeFile(cachedPath, bytes);
  return bytes;
}

async function install(bundle) {
  const data = JSON.parse(gunzipSync(await download(bundle)).toString('utf8'));
  const all = new Set(bundle.files ?? Object.keys(data));
  if (!all.size) throw new Error('Empty photo bundle ' + bundle.name);
  for (const file of all) {
    if (!bundle.allowed.test(file) || !data[file]) throw new Error('Missing photograph ' + file);
    const target = join(destination, file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, Buffer.from(data[file], 'base64'));
  }
  console.info('Installed ' + all.size + ' photos from ' + bundle.name);
}

async function readJson(name) {
  return JSON.parse(await readFile(join(destination, name), 'utf8'));
}

const catalog = await readJson('catalog.json');
const rooms = await readJson('rooms.json');
// Frames with a new image and legacy studio revisions share one verified download.
const newFrames = rooms.frames.filter(frame => frame.image.startsWith('room-fits/'));
const bundles = [
  {
    name: 'product-photos.json.gz', release: 'loft46-studio-v2.9',
    hash: '633f699a0df9e196bdf701202c81c27200487ec69b284c8e5411e2e3a427a15e',
    variable: 'LOFT_PRODUCT_PHOTOS_ARCHIVE', allowed: /^photos\/[a-z0-9-]+\.webp$/,
    files: catalog.products.flatMap(p => p.pics.map(pic => pic.preview)),
  },
  {
    name: 'room-fits.json.gz', release: 'loft46-studio-v2.11',
    hash: '1d474ea3b4d460ae36b1c6859c128c1239f69639519114fa92097d9ca4f5d778',
    variable: 'LOFT_ROOM_PHOTOS_ARCHIVE', allowed: /^room-fits\/(full|thumbs)\/[a-z0-9-]+\.webp$/,
    files: newFrames.flatMap(frame => [frame.image, frame.thumb]),
  },
  {
    name: 'entrance-photos.json.gz', release: 'loft46-studio-v2.12',
    hash: '6fb733c64fdf8d123f84b097a95fc8fb4f28fa0813e0ef9b2737cae2659b63b1',
    variable: 'LOFT_ENTRANCE_PHOTOS_ARCHIVE', allowed: /^entrance-photos\/[a-z0-9-]+\.webp$/,
  },
  {
    name: 'washroom-photos.json.gz', release: 'loft46-studio-v2.13',
    hash: '7c15433b45886c5c868fe7498376cb15dc90cf97593adaccbf83435f707f4086',
    variable: 'LOFT_WASHROOM_PHOTOS_ARCHIVE', allowed: /^washroom-photos\/[a-z0-9-]+\.webp$/,
  },
];

for (const bundle of bundles) {
  try {
    await install(bundle);
  } catch (error) {
    if (process.env.CI || process.env[bundle.variable] || bundle.name !== 'product-photos.json.gz') throw error;
    // The catalog retains original seller URLs for a fresh offline source checkout.
    console.warn('Product previews will use seller URLs. ' + error.message);
  }
}

// Older links to image files still resolve to the current wall finish on a published site.
if (!development) {
  const studio = JSON.parse(await readFile('src/lib/loft/concepts/photofits.json', 'utf8'));
  const aliases = new Map(Object.entries(studio.aliases));
  for (const shot of studio.photos.filter(shot => shot.revised)) aliases.set(shot.id, shot.id);
  for (const [file, canonical] of aliases) {
    for (const [source, folder] of [['full', ''], ['thumbs', 'thumbs']]) {
      await copyFile(join(destination, 'room-fits', source, 'studio-' + canonical + '.webp'),
        join(root, 'loft/concepts/photos', folder, file + '.webp'));
    }
  }
}
