// Run with Node from any directory. Only registered reader books are sources.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import language from '../assistant-language.js';

const root = new URL('../', import.meta.url);
const out = new URL('assets/assistant-index/', root);
const json = async file => JSON.parse(await readFile(new URL(file, root), 'utf8'));
const reader = await readFile(new URL('main.js', root), 'utf8');
// Read the reader's two literal lists without evaluating browser code.
function list(name) {
    const literal = reader.split('const ' + name + ' = ')[1].split(']')[0];
    return [...literal.matchAll(/['"]([^'"]+)['"]/g)].map(m => m[1]);
}
const shared = new Set(list('MANIFEST_2_DATA_IDS'));
const catalog = new Map();
for (const file of list('MANIFEST_FILES')) {
    const data = await json(file);
    const books = data.books || data.data || data;
    for (const [key, item] of Object.entries(books)) {
        const id = Array.isArray(books) ? item.id || item.book_id || item.slug : key;
        if (!id || /[\\/]/.test(id) || item.pdf_url) continue;
        const folder = file.endsWith('/manifest_2.json') ? (shared.has(id) ? 'data' : 'root')
            : file.match(/manifests\/([^/]+)/)?.[1] || 'root';
        const upload = './data/books/' + id + '.json';
        const path = [item.json_url, item.file].includes(upload) ? upload : './data/books/' + folder + '/' + id + '.json';
        const { title, series, volume } = item;
        const author = item.author || item.writer || item.authors || item.author_name;
        catalog.set(id, { id, title, series, volume, author, path });
    }
}
// The standalone chat needs titles and paths, never the multi-megabyte tables of contents.
// Keep this separate from the optional shard index so progressive search works without it.
await writeFile(new URL('assets/assistant-books.json', root),
    '[\n' + [...catalog.values()].map(book => JSON.stringify(book)).join(',\n') + '\n]\n');
if (process.argv.includes('--books-only')) process.exit(0);

const { words, stem, root: triliteral, shard, shardCount, concepts, buckets } = language;
const postings = new Map();
const roots = new Map();
const meanings = new Map();
const cache = new Map();
const books = [];
let ordinal = 0;
const pageNumber = page => Number(String(page.page_number).replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15));

function post(map, key, n) {
    let row = map.get(key);
    if (!row) map.set(key, row = []);
    if (row.at(-1) !== n) row.push(n);
}
for (const id of [...catalog.keys()].sort()) {
    const book = await json(catalog.get(id).path);
    if (!book.pages?.length) throw Error('Missing pages in ' + id);
    const bookId = books.length;
    books.push([id, ordinal]);
    const seen = new Set();
    for (const page of book.pages.sort((a, b) => pageNumber(a) - pageNumber(b))) {
        // A small fixed set of paragraph buckets per page is sufficient for
        // co-occurrence rejection. Collisions only cause extra source checks.
        const parts = page.content.split(/<\/p\s*>|<br\b[^>]*>/i);
        for (let bucket = 0; bucket < Math.min(parts.length, buckets); bucket++) {
            for (let i = bucket; i < parts.length; i += buckets) {
                const text = parts[i].replace(/<\/?(?:p|div|li|td|h[1-6]|section|blockquote)\b[^>]*>/gi, ' ')
                    .replace(/<[^>]*>/g, '').replace(/&#(x[\da-f]+|\d+);/gi, (_, n) =>
                        String.fromCodePoint(Number(n.replace(/^x/i, '0x')) || 32));
                for (const token of words(text)) {
                    if (token.length < 2) continue;
                    let key = cache.get(token);
                    if (!key) cache.set(token, key = stem(token));
                    post(postings, key, ordinal * buckets + bucket);
                    seen.add(key);
                }
            }
        }
        ordinal++;
    }
    for (const key of seen) {
        const family = triliteral(key);
        if (family) post(roots, family, bookId);
        for (const concept of concepts.get(key) || []) post(meanings, concept, bookId);
    }
    if (books.length % 100 === 0) console.log(books.length, 'books', ordinal, 'pages');
}

// Global page ordinals give both a compact book ID (via the offset table)
// and exact page intersections for common terms. Dense lists become bitsets.
function encode(row, size) {
    if (row.length > size / 12) {
        const bits = Buffer.alloc(Math.ceil(size / 8));
        for (const n of row) bits[n >> 3] |= 1 << (n & 7);
        return '.' + bits.toString('base64');
    }
    const bytes = [];
    let previous = 0;
    for (const n of row) {
        let delta = n - previous;
        previous = n;
        while (delta >= 128) {
            bytes.push((delta & 127) | 128);
            delta >>>= 7;
        }
        bytes.push(delta);
    }
    return Buffer.from(bytes).toString('base64');
}

const parts = Array.from({ length: shardCount }, () => ({}));
for (const [key, pages] of postings) parts[shard(key)][key] = encode(pages, ordinal * buckets);
// Co-locate root filters with their surface keys to avoid extra requests.
for (const key of postings.keys()) {
    const family = triliteral(key);
    if (family) parts[shard(key)]['~' + family] = encode(roots.get(family), books.length);
}
const spellings = [...postings.keys()].filter(key => key.length >= 3 && key.length <= 10)
    .sort((a, b) => postings.get(b).length - postings.get(a).length).slice(0, 12000);
const version = 2;
await mkdir(out, { recursive: true });
const save = (name, value) => writeFile(new URL(name + '.json', out), JSON.stringify(value) + '\n');
for (const [index, rows] of parts.entries()) await save(index, { version, index, rows });
await save('catalog', { version, buckets, books, pages: ordinal, meanings: Object.fromEntries(
    [...meanings].map(([id, row]) => [id, encode(row, books.length)])) });
await save('spellings', spellings);
console.log({ books: books.length, pages: ordinal, stems: postings.size, shards: parts.length, path: fileURLToPath(out) });
