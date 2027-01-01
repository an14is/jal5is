// Shared by Settings, the reader and the worker. Only explicit actions write book payloads.
const OfflineStore = (() => {
    'use strict';
    const BOOKS = 'offline-books-v1';
    const LEGACY = 'jal5is-offline-books-v1';
    const DB = 'jal5is-downloads-v1';
    const SHELF = 'jal5is_downloaded_volumes';
    const compress = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
    const zipped = f => compress && f.gzip <= f.size * .4;
    const bytes = f => zipped(f) ? f.gzip : f.size;
    const fresh = () => ({ books: {}, queue: [] });
    const volumes = books => books.flatMap(b => b.files);

    const UNLOCK = 'jal5is_test_downloads';
    const CONFIG = 'jal5is_remote_config_cache';
    function read(key) {
        try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
    }
    function enabled(config) {
        return config?.offlineDownloads?.enabled === true || read(UNLOCK) === true;
    }
    function validateConfig(value) {
        const record = data => !!data && typeof data === 'object' && !Array.isArray(data);
        if (!record(value) || !Object.keys(value).length) return null;
        if (value.offlineDownloads !== undefined && typeof value.offlineDownloads?.enabled !== 'boolean') return null;
        if (['splash', 'tour', 'features', 'analytics', 'branding'].some(key =>
            value[key] !== undefined && !record(value[key]))) return null;
        return value;
    }
    const cachedConfig = () => validateConfig(read(CONFIG));
    function validateAudioList(items) {
        if (!Array.isArray(items)) return null;
        const tracks = items.filter(item => {
            if (typeof item?.url !== 'string' || !/^https:\/\//i.test(item.url.trim())
                || typeof item.title !== 'string' || !item.title.trim()) return false;
            try {
                const url = new URL(item.url);
                return !url.username && !url.password && url.origin !== location.origin;
            } catch { return false; }
        });
        return tracks.length || !items.length ? tracks : null;
    }
    let configSource = 'default';

    async function metadata(path, key, validate) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), key === CONFIG ? 8000 : 5000);
        try {
            const response = await fetch(path, { cache: 'no-store', signal: controller.signal });
            const data = response.ok && validate(await response.json());
            if (data) {
                const cached = response.headers.has('X-Offline-Shell');
                if (key === CONFIG) configSource = cached ? 'cache' : 'remote';
                const previous = cached && validate(read(key));
                if (previous) return previous;
                try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* Optional snapshot. */ }
                return data;
            }
        } catch { /* Offline or invalid JSON. */ }
        finally { clearTimeout(timer); }
        const previous = validate(read(key));
        if (key === CONFIG && previous) configSource = 'cache';
        return previous;
    }
    const loadConfig = () => metadata('./remote-config.json', CONFIG, validateConfig);

    async function catalog() {
        const response = await fetch('./offline-manifest.json', { cache: 'no-store' });
        if (!response.ok) throw Error('Missing manifest');
        const { books } = await response.json();
        if (!Array.isArray(books) || !books.length) throw Error('Empty manifest');
        return books;
    }

    // Short transactions, with no open connections left across navigation/deletion.
    function database(value) {
        return new Promise((resolve, reject) => {
            const open = indexedDB.open(DB, 1);
            open.onupgradeneeded = () => open.result.createObjectStore('state');
            open.onerror = () => reject(open.error);
            open.onsuccess = () => {
                const db = open.result;
                const tx = db.transaction('state', value ? 'readwrite' : 'readonly');
                const store = tx.objectStore('state');
                const request = value ? store.put(value, 'downloads') : store.get('downloads');
                tx.oncomplete = () => resolve(request.result);
                tx.onabort = () => reject(tx.error);
                db.close();
            };
        });
    }

    function exclusive(task, busy) {
        if (!navigator.locks) return task();
        return navigator.locks.request(DB, { ifAvailable: true }, lock => lock ? task() : busy());
    }

    const complete = (book, state, present) => state.books[book.id]?.status === 'complete'
        && book.files.every(file => present.has(file.path));

    async function snapshot(books) {
        const state = await database() || fresh();
        const cache = await caches.has(BOOKS) ? await caches.open(BOOKS) : null;
        const keys = new Set(cache ? (await cache.keys()).map(r => r.url) : []);
        const present = new Set(volumes(books).filter(f => keys.has(new URL(f.path, location.href).href)).map(f => f.path));
        return { state, present };
    }

    function savedIds(books, state, present) {
        return volumes(books.filter(b => complete(b, state, present))).map(f => f.id);
    }

    function syncShelf(books, state, present) {
        const ids = savedIds(books, state, present);
        try { localStorage.setItem(SHELF, JSON.stringify(ids)); } catch { /* Optional shelf mirror. */ }
        return ids;
    }

    async function prepare(signal) {
        if (!navigator.serviceWorker.controller) {
            const registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
            const worker = registration.installing || registration.waiting || registration.active;
            await new Promise((resolve, reject) => {
                const check = () => {
                    if (worker.state === 'activated') resolve();
                    if (worker.state === 'redundant') reject(Error('Installation failed'));
                };
                worker.addEventListener('statechange', check);
                signal.addEventListener('abort', () => reject(signal.reason), { once: true });
                check();
            });
        }
        if (signal.aborted) throw signal.reason;
        return caches.open(BOOKS);
    }

    async function downloadFile(cache, file, signal) {
        const old = await cache.match(file.path);
        if (old?.headers.get('X-Offline-Version') === file.version) return;
        for (let attempt = 0; ; attempt++) {
            const response = await fetch(file.path, {
                cache: 'no-store', signal, headers: { 'X-Offline-Download': '1' }
            });
            if (response.status === 429 || response.status >= 500) {
                await response.body?.cancel();
                if (attempt >= 3) throw Error('Server busy');
                await new Promise(resolve => setTimeout(resolve, 1000 * 2 ** attempt));
                continue;
            }
            if (response.status !== 200 || !response.body || !response.headers.get('Content-Type')?.includes('json')) throw Error('Missing volume');
            let received = 0;
            const checked = response.body.pipeThrough(new TransformStream({
                transform(chunk, stream) {
                    received += chunk.byteLength;
                    stream.enqueue(chunk);
                },
                flush() {
                    if (received !== file.size) throw Error('Incomplete volume');
                }
            }), { signal });
            const body = zipped(file) ? checked.pipeThrough(new CompressionStream('gzip')) : checked;
            await cache.put(file.path, new Response(body, { headers: {
                'Content-Type': 'application/json', 'X-Offline-Version': file.version,
                'X-Offline-Encoding': zipped(file) ? 'gzip' : 'identity'
            } }));
            return;
        }
    }

    // Stream one volume at a time. A failed file or database commit leaves
    // no new completion record. The Settings queue can reuse finished files.
    async function save(book, books, state, present, cache, signal, progress) {
        for (const file of book.files) {
            if (signal.aborted) throw signal.reason;
            await downloadFile(cache, file, signal);
            present.add(file.path);
            progress?.();
        }
        if (signal.aborted) throw signal.reason;
        await commit(book, books, state, present, true);
    }

    async function remove(book, books, state, present) {
        const cache = await caches.open(BOOKS);
        for (const file of book.files) {
            await cache.delete(file.path);
            present.delete(file.path);
        }
        await commit(book, books, state, present, false);
    }

    async function commit(book, books, state, present, saved) {
        const next = { ...state, books: { ...state.books }, queue: state.queue.filter(id => id !== book.id) };
        if (saved) next.books[book.id] = { version: book.version, status: 'complete' };
        else delete next.books[book.id];
        await database(next);
        Object.assign(state, next);
        syncShelf(books, state, present);
    }

    return { validateAudioList, validateConfig, get configSource() { return configSource; },
        BOOKS, LEGACY, DB, SHELF, UNLOCK, bytes, fresh, volumes, enabled, cachedConfig, loadConfig,
        metadata, catalog, database, exclusive, complete, snapshot, savedIds, syncShelf, prepare, save, remove };
})();
