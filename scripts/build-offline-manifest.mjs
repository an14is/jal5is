// Run with Node from any directory. Use the reader's shelf rules and catalog order.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root));
const main = (await read('main.js')).toString();
function list(name) {
    const literal = main.split('const ' + name + ' = ')[1].split(']')[0];
    return [...literal.matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1]);
}
const rules = main.match(/function getVolumeNumber\b[^]*?function getBookCategory\b[^]*?\n}/)[0];
const { getGroupName, getVolumeNumber, getBookCategory } = runInNewContext(
    await read('library-data.js') + '\n' + rules + '\n({getGroupName, getVolumeNumber, getBookCategory})'
);

const shared = new Set(list('MANIFEST_2_DATA_IDS'));
const catalog = new Map();
for (const file of list('MANIFEST_FILES')) {
    const data = JSON.parse(await read(file));
    const books = data.books || data.data || data;
    for (const [key, item] of Object.entries(books)) {
        const id = Array.isArray(books) ? item.id || item.book_id || item.slug : key;
        if (!id || /[\\/]/.test(id)) throw Error('Invalid book ID in ' + file);
        const folder = file.endsWith('/manifest_2.json') ? (shared.has(id) ? 'data' : 'root')
            : file.match(/manifests\/([^/]+)/)?.[1] || 'root';
        const name = encodeURIComponent(id) + '.json';
        const upload = './data/books/' + name;
        const path = [item.json_url, item.file].includes(upload) ? upload : './data/books/' + folder + '/' + name;
        catalog.set(id, { ...catalog.get(id), ...item, id, path });
    }
}

// Preserve shelf order and grouping without precaching covers or tables of contents.
const compact = [...catalog.values()].map(({ id, title, series, category, volume, total_pages, pdf_url, path }) =>
    JSON.stringify({ id, title, series, category, volume, total_pages, pdf_url, _bookPath: path }));
await writeFile(new URL('offline-catalog.json', root), '[\n' + compact.join(',\n') + '\n]\n');
if (process.argv.includes('--catalog-only')) process.exit(0);

const groups = new Map();
for (const book of catalog.values()) {
    if (book.pdf_url) continue;
    const title = getGroupName(book, book.id);
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push(book);
}
const digest = data => createHash('sha256').update(data).digest('hex').slice(0, 24);
const books = [];
let raw = 0, compressed = 0;
for (const [title, volumes] of groups) {
    volumes.sort((a, b) => getVolumeNumber(a) - getVolumeNumber(b));
    const files = [];
    for (const { id, path } of volumes) {
        const data = await read(path);
        const size = data.length;
        const gzip = gzipSync(data).length;
        files.push({ id, path, size, gzip, version: digest(data) });
        raw += size;
        compressed += gzip;
    }
    const version = digest(JSON.stringify(files.map(f => [f.path, f.version])));
    books.push({ id: files[0].id, title, category: getBookCategory(volumes[0]), version, files });
}
if (!books.length) throw Error('Empty catalog');
await writeFile(new URL('offline-manifest.json', root),
    '{"books":[\n' + books.map(book => JSON.stringify(book)).join(',\n') + '\n]}\n');
console.log({ titles: books.length, volumes: catalog.size, raw, compressed });
