import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

const directory = 'assets/covers';
const maxBytes = 12 * 1024 * 1024;
const urlPattern = /https:\/\/i\.ibb\.co\/[^\s"'`<>\\)]+/g;
const mapPattern = /^const LOCAL_BOOK_COVERS = (\{[\s\S]*?\});$/m;
const main = await readFile('main.js', 'utf8');
// Do not rewrite the original URL keys inside a previous run's lookup table.
const source = main.replace(mapPattern, 'const LOCAL_BOOK_COVERS = {};');
const urls = new Set(source.match(urlPattern));
const manifestUrls = new Set();

// The reader loads its built-in covers from these manifests. Keep them read-only.
const files = source.match(/const MANIFEST_FILES = (\[[\s\S]*?\]);/)?.[1];
for (const file of JSON.parse(files || '[]')) {
  const data = JSON.parse(await readFile(file, 'utf8'));
  for (const book of Object.values(data.books ?? data.data ?? data)) {
    const url = book?.cover?.trim();
    if (url?.startsWith('https://i.ibb.co/')) {
      urls.add(url);
      manifestUrls.add(url);
    }
  }
}
if (manifestUrls.size && !mapPattern.test(main)) throw new Error('Missing LOCAL_BOOK_COVERS in main.js');

function imageType(bytes) {
  if (bytes.length < 32 || bytes.length > maxBytes) return null;
  if (bytes.readUInt16BE() === 0xffd8 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9) return 'jpeg';
  if (bytes.toString('hex', 0, 8) === '89504e470d0a1a0a' && bytes.subarray(-8, -4).toString() === 'IEND') return 'png';
  if (/^GIF8[79]a$/.test(bytes.toString('ascii', 0, 6)) && bytes.at(-1) === 0x3b) return 'gif';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
      && bytes.readUInt32LE(4) + 8 === bytes.length) return 'webp';
  return null;
}

await mkdir(directory, { recursive: true });
const existing = await readdir(directory);
async function mirror(url) {
  const stem = 'ibb-' + createHash('sha256').update(url).digest('hex').slice(0, 24);
  for (const name of existing.filter(name => name.startsWith(stem + '.'))) {
    const file = directory + '/' + name;
    const type = imageType(await readFile(file));
    if (type && name === stem + '.' + type) return file;
  }

  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  const mime = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (!response.ok || !mime?.startsWith('image/')) throw new Error('HTTP ' + response.status + ', ' + mime);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > maxBytes) throw new Error('Image exceeds size limit');
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  const type = imageType(bytes);
  if (!type || mime !== 'image/' + type) throw new Error('Invalid or mismatched image');
  const file = directory + '/' + stem + '.' + type;
  await writeFile(file, bytes);
  return file;
}

const mirrored = new Map();
for (const url of [...urls].sort()) {
  try {
    mirrored.set(url, await mirror(url));
  } catch (error) {
    console.warn('Keeping remote cover:', url, error.message);
  }
}

const aliases = Object.fromEntries([...mirrored].filter(([url]) => manifestUrls.has(url)));
const updated = source
  .replace(urlPattern, url => mirrored.get(url) ?? url)
  .replace(mapPattern, () => 'const LOCAL_BOOK_COVERS = ' + JSON.stringify(aliases, null, 4) + ';');
if (updated !== main) await writeFile('main.js', updated);
console.log('Local covers: ' + mirrored.size + '/' + urls.size + ' unique URLs.');
