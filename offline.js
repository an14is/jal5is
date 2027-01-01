// Settings only. The reader and search never open this database or populate the cache.
(() => {
    "use strict";
    const BOOKS = 'offline-books-v1';
    const LEGACY = 'jal5is-offline-books-v1';
    const DB = 'jal5is-downloads-v1';
    const SHELF = 'jal5is_downloaded_volumes';
    const $ = id => document.getElementById(id);
    const compress = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
    const zipped = f => compress && f.gzip <= f.size * .4;
    const bytes = f => zipped(f) ? f.gzip : f.size;
    const mb = n => (n / 1e6).toLocaleString('ar', { maximumFractionDigits: 2 }) + ' م.ب';
    const size = files => files.reduce((sum, f) => sum + bytes(f), 0);
    const fresh = () => ({ books: {}, queue: [] });
    let state = fresh();
    let catalog = [], present = new Set(), legacy = false, started = false;
    let enabled = false, active = null, wake = null, taps = 0;
    const done = b => state.books[b.id]?.status === 'complete';
    const missing = b => state.books[b.id]?.status === 'missing';
    const outdated = b => (done(b) || missing(b)) && state.books[b.id].version !== b.version;
    const volumes = books => books.flatMap(b => b.files);
    const status = message => { $('downloadStatus').textContent = message; };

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

    // A small mirror for the existing synchronous shelf filter, never a source of completion.
    function syncShelf() {
        try {
            localStorage.setItem(SHELF, JSON.stringify(volumes(catalog.filter(done)).map(f => f.id)));
        } catch { /* Cache-first reading works independently. */ }
    }

    function selection() {
        const category = $('downloadCategory').value;
        const id = $('downloadBook').value;
        return catalog.filter(b => id ? b.id === id : b.category === category);
    }

    function showSize() {
        const files = volumes(selection());
        $('selectionSize').textContent = 'حجم التحميل قبل الضغط ' + mb(files.reduce((n, f) => n + f.size, 0))
            + '، وعلى الجهاز نحو ' + mb(size(files));
    }

    function listBooks() {
        const category = $('downloadCategory').value;
        const select = $('downloadBook');
        const previous = select.value;
        select.replaceChildren();
        if (category) select.add(new Option('كل كتب القسم', ''));
        for (const book of catalog) {
            if (category && category !== book.category) continue;
            const label = outdated(book) ? ' — يوجد تحديث' : missing(book) ? ' — ناقص' : done(book) ? ' — تم التحميل' : '';
            select.add(new Option(book.title + label, book.id));
        }
        if (previous && [...select.options].some(o => o.value === previous)) select.value = previous;
        showSize();
    }
    $('downloadCategory').onchange = () => {
        $('downloadBook').selectedIndex = -1;
        listBooks();
    };
    $('downloadBook').onchange = showSize;
    $('chooseDownload').onclick = () => {
        const picker = $('downloadPicker');
        picker.hidden = !picker.hidden;
        $('chooseDownload').setAttribute('aria-expanded', String(!picker.hidden));
    };

    function render() {
        const pending = state.queue.length > 0;
        const files = volumes(catalog).filter(f => present.has(f.path));
        $('downloadUsage').textContent = 'اكتمل تحميل ' + catalog.filter(done).length + ' من العناوين. المساحة المستخدمة للكتب نحو '
            + mb(size(files)) + (legacy ? '، عدا المحفوظات القديمة.' : '.');
        $('newDownloads').hidden = !enabled || !catalog.length || !!active || pending;
        $('downloadAll').hidden = config?.offlineDownloads?.allowAll === false;
        $('restoreDownloads').hidden = !catalog.some(missing);
        $('pauseDownload').hidden = !active;
        $('resumeDownload').hidden = !!active || !pending || !catalog.length;
        $('removeDownloads').hidden = !!active || !(started || legacy);
        $('downloadProgress').hidden = !active && !pending;
        if (pending) {
            const remaining = volumes(catalog.filter(b => state.queue.includes(b.id)));
            $('downloadProgress').max = state.total || remaining.length || 1;
            $('downloadProgress').value = Math.max(0, state.total - remaining.filter(f => !present.has(f.path)).length);
        }
    }

    async function reconcile() {
        state = await database() || fresh();
        const cache = await caches.has(BOOKS) ? await caches.open(BOOKS) : null;
        const keys = new Set(cache ? (await cache.keys()).map(r => r.url) : []);
        present = new Set(volumes(catalog).filter(f => keys.has(new URL(f.path, location.href).href)).map(f => f.path));
        const previous = new Set(saved(SHELF) || []);
        let changed = false;
        for (const b of catalog) {
            const record = state.books[b.id];
            if (!record && b.files.some(f => previous.has(f.id))) {
                // A surviving shelf hint alone cannot prove that all files are intact.
                state.books[b.id] = { status: 'missing', version: b.version };
                changed = true;
            } else if (done(b) && !b.files.every(f => present.has(f.path))) {
                record.status = 'missing';
                changed = true;
            }
        }
        if (changed) await database(state);
        syncShelf();
        if (catalog.some(missing)) status('أزال النظام بعض ملفات الكتب أو بياناتها.' +
            (enabled ? ' يمكنك إعادة تحميل الكتب الناقصة.' : ''));
        else if (state.queue.length) status('التحميل متوقّف. اضغط استئناف التحميل للمتابعة وأبقِ هذه الصفحة مفتوحة أثناء التحميل.');
        else if (catalog.some(outdated)) status('يوجد تحديث لبعض الكتب المحمّلة. اختر الكتاب لتحديثه.');
    }

    function explain(error) {
        if (['QuotaExceededError', 'UnknownError'].includes(error.name)) {
            status('توقّف التحميل لتعذّر التخزين. حرّر مساحة على الجهاز ثم استأنف التحميل. بقيت الكتب المكتملة محفوظة.');
        } else if (error.name === 'AbortError') {
            status(navigator.onLine ? 'توقّف التحميل مؤقتًا.' : 'انقطع الاتصال. استأنف التحميل عند عودة الإنترنت.');
        } else {
            status('تعذّر الاتصال أو التحميل. تحقّق من الإنترنت ثم أعد المحاولة. بقيت الكتب المكتملة محفوظة.');
        }
    }

    async function init() {
        await configReady;
        enabled = config?.offlineDownloads?.enabled === true || saved('jal5is_test_downloads') === true;
        legacy = !!saved('jal5is_offline_book_ids_v1')?.length;
        started = saved(SHELF) !== null;
        try {
            started ||= await caches.has(BOOKS) || (await indexedDB.databases?.())?.some(db => db.name === DB);
            if (!enabled && !started && !legacy) return;
            $('downloads').hidden = false;
            if (!navigator.serviceWorker || !window.indexedDB) throw Error();
            const response = await fetch('./offline-manifest.json', { cache: 'no-store' });
            if (!response.ok) throw Error();
            catalog = (await response.json()).books.sort((a, b) => a.title.localeCompare(b.title, 'ar'));
            const files = volumes(catalog);
            $('downloadSummary').textContent = files.length + ' كتابًا وجزءًا ضمن ' + catalog.length
                + ' عنوانًا. حجم التحميل قبل الضغط ' + mb(files.reduce((n, f) => n + f.size, 0))
                + '، وعلى الجهاز نحو ' + mb(size(files)) + '. قد يزيل النظام الملفات عند الحاجة إلى مساحة.';
            if (started && !active) await exclusive(reconcile);
            const categories = new Set(catalog.map(b => b.category));
            $('downloadCategory').replaceChildren(new Option('كل الأقسام', ''));
            for (const category of categories) $('downloadCategory').add(new Option(category, category));
            listBooks();
        } catch {
            if (!enabled && !started && !legacy) return;
            $('downloads').hidden = false;
            status('تعذّر فتح فهرس التحميل أو التخزين. تحقّق من الاتصال ودعم المتصفّح.');
        }
        render();
    }

    async function screenOn() {
        if (wake || !active || document.hidden) return;
        try {
            const lock = await navigator.wakeLock.request('screen');
            if (!active || wake) return lock.release();
            wake = lock;
            lock.onrelease = () => { if (wake === lock) wake = null; };
        } catch { /* Optional on WebView. */ }
    }
    document.addEventListener('visibilitychange', screenOn);
    const pause = () => active?.abort();
    window.addEventListener('offline', pause);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', e => { if (e.persisted) init(); });

    async function prepare(signal) {
        const registration = await navigator.serviceWorker.register('./sw.js', { scope: './' });
        const worker = registration.installing || registration.waiting || registration.active;
        const channel = new MessageChannel();
        let timer;
        try {
            await new Promise((resolve, reject) => {
                timer = setTimeout(() => reject(Error('Shell timeout')), 60000);
                const check = () => {
                    if (worker.state === 'redundant') reject(Error('Worker failed'));
                    if (worker.state !== 'activated') return;
                    channel.port1.onmessage = ({ data }) => {
                        if (data === 'ready') resolve();
                        else reject(new DOMException('Shell', data));
                    };
                    worker.postMessage('prepare-offline', [channel.port2]);
                };
                worker.addEventListener('statechange', check);
                signal.onabort = () => reject(signal.reason);
                if (signal.aborted) reject(signal.reason);
                else check();
            });
        } finally {
            signal.onabort = null;
            clearTimeout(timer);
            channel.port1.close();
        }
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
            if (response.status !== 200 || !response.body) throw Error('Missing volume');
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

    async function run(books) {
        active = new AbortController();
        const { signal } = active;
        screenOn();
        try {
            if (!started) {
                try { navigator.storage.persist().catch(() => {}); } catch { /* Best effort. */ }
            }
            // Another settings tab may have finished or deleted books since the picker opened.
            state = await database() || state;
            started = true;
            if (books) {
                books = books.filter(b => !done(b) || outdated(b));
                if (!books.length) {
                    status('جميع الكتب المختارة محمّلة بالفعل.');
                    return;
                }
                state.queue = books.map(b => b.id);
                state.total = volumes(books).length;
            }
            render();
            status('جارٍ تجهيز المكتبة. أبقِ هذه الصفحة مفتوحة أثناء التحميل.');
            await database(state);
            await prepare(signal);
            const cache = await caches.open(BOOKS);
            // One streamed volume at a time limits memory pressure in Android WebView.
            while (state.queue.length) {
                if (signal.aborted) throw signal.reason;
                const book = catalog.find(b => b.id === state.queue[0]);
                if (!book) {
                    state.queue.shift();
                    await database(state);
                    continue;
                }
                state.books[book.id] = { version: book.version, status: 'partial' };
                await database(state);
                for (const file of book.files) {
                    if (signal.aborted) throw signal.reason;
                    status('جارٍ تحميل «' + book.title + '». أبقِ هذه الصفحة مفتوحة أثناء التحميل.');
                    await downloadFile(cache, file, signal);
                    present.add(file.path);
                    render();
                }
                state.books[book.id].status = 'complete';
                state.queue.shift();
                await database(state);
                syncShelf();
                render();
            }
            status('اكتمل التحميل. افتح «المحفوظة بدون نت» في الرواق للقراءة.');
        } catch (error) {
            explain(signal.aborted ? new DOMException('Paused', 'AbortError') : error);
        } finally {
            active = null;
            wake?.release().catch(() => {});
            wake = null;
            listBooks();
            render();
        }
    }

    function exclusive(task) {
        if (!navigator.locks) return task();
        return navigator.locks.request(DB, { ifAvailable: true }, lock => {
            if (lock) return task();
            status('تُدار التحميلات في صفحة أخرى.');
        });
    }
    function start(books) {
        if (active || (books && !enabled)) return;
        exclusive(() => run(books));
    }
    $('downloadAll').onclick = () => {
        if (config?.offlineDownloads?.allowAll !== false) start(catalog);
    };
    $('restoreDownloads').onclick = () => start(catalog.filter(missing));
    $('downloadSelection').onclick = () => start(selection());
    $('pauseDownload').onclick = pause;
    $('resumeDownload').onclick = () => start();
    $('removeDownloads').onclick = () => {
        $('confirmRemoval').hidden = false;
        $('cancelRemoval').focus();
    };
    $('cancelRemoval').onclick = () => { $('confirmRemoval').hidden = true; };
    $('deleteDownloads').onclick = () => exclusive(async () => {
        try {
            for (const name of await caches.keys()) {
                if (name === BOOKS || name === LEGACY || /^jal5is-offline-shell-v\d+$/.test(name)) await caches.delete(name);
            }
            await new Promise((resolve, reject) => {
                const request = indexedDB.deleteDatabase(DB);
                request.onsuccess = resolve;
                request.onerror = () => reject(request.error);
            });
            for (const key of [SHELF, 'jal5is_offline_book_ids_v1', 'jal5is_offline_book_urls_v1']) localStorage.removeItem(key);
            state = fresh();
            present.clear();
            started = legacy = false;
            $('confirmRemoval').hidden = true;
            status('حُذفت الكتب المحمّلة وتم تفريغ المساحة.');
            listBooks();
            render();
        } catch { status('تعذّر الحذف. أغلق صفحات المكتبة الأخرى ثم أعد المحاولة.'); }
    });
    $('webVersion').onclick = () => {
        if (++taps !== 7) return;
        try { localStorage.setItem('jal5is_test_downloads', 'true'); } catch { return; }
        init().then(() => $('downloads').scrollIntoView());
    };
    init();
})();
