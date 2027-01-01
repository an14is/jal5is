// Settings picker, queue controls and storage management.
(() => {
    "use strict";
    const { BOOKS, LEGACY, DB, SHELF, bytes, fresh, volumes, database } = OfflineStore;
    const $ = id => document.getElementById(id);
    const mb = n => (n / 1e6).toLocaleString('ar', { maximumFractionDigits: 2 }) + ' م.ب';
    const size = files => files.reduce((sum, f) => sum + bytes(f), 0);
    let state = fresh();
    let catalog = [], present = new Set(), legacy = false, started = false;
    let enabled = false, active = null, wake = null, taps = 0;
    const done = b => OfflineStore.complete(b, state, present);
    const missing = b => state.books[b.id]?.status === 'missing';
    const outdated = b => (done(b) || missing(b)) && state.books[b.id].version !== b.version;
    const status = message => { $('downloadStatus').textContent = message; };

    const picker = $('downloadPicker');
    const choose = $('chooseDownload');
    const search = $('downloadSearch');
    const options = $('downloadOptions');
    const placeholder = choose.textContent;
    let selected = null;

    function normalize(text) {
        return text.toLowerCase().trim().replace(/[\u064B-\u065F\u0670ـ]/g, '')
            .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىئی]/g, 'ي').replace(/ؤ/g, 'و')
            .replace(/[٠-٩۰-۹]/g, d => String(d.charCodeAt(0) & 15));
    }

    function selection() {
        if (!selected?.value) return [];
        return catalog.filter(book => book[selected.field] === selected.value);
    }

    // Check both fresh selections and persisted queues, including older versions
    // that could queue the whole library. Completed files are always retained.
    function validBatch(books) {
        return books.length > 0 && books.length < catalog.length;
    }
    function validQueue() {
        const ids = new Set(state.queue);
        const books = catalog.filter(b => ids.has(b.id));
        if (!validBatch(books) || books.length !== state.queue.length
            || !Number.isInteger(state.total) || state.total < volumes(books).length
            || state.total >= volumes(catalog).length) return false;
        // An old whole-library job may already have removed completed titles
        // from its queue. Only explicit repairs can span multiple categories.
        const category = books[0].category;
        return state.repair === true || (books.every(b => b.category === category)
            && state.total <= volumes(catalog.filter(b => b.category === category)).length);
    }
    function showSelection() {
        const books = selection();
        const valid = validBatch(books);
        const files = volumes(books);
        choose.textContent = valid ? (selected.field === 'id' ? books[0].title : selected.value) : placeholder;
        $('downloadSelection').disabled = !valid;
        $('selectionSize').textContent = valid ? 'حجم التحميل قبل الضغط ' + mb(files.reduce((n, f) => n + f.size, 0))
            + '، وعلى الجهاز نحو ' + mb(size(files)) : '';
    }

    function filterOptions() {
        const query = normalize(search.value);
        let count = 0;
        for (const row of options.children) {
            row.hidden = !row.dataset.search.includes(query);
            if (!row.hidden) count++;
        }
        $('downloadEmpty').hidden = !!count;
        options.scrollTop = 0;
    }
    function setOpen(open) {
        choose.setAttribute('aria-expanded', String(open));
        picker.hidden = !open;
        if (open) {
            if (!options.childElementCount) listBooks();
            search.value = '';
            filterOptions();
            options.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
        }
    }
    function listBooks() {
        const rows = document.createDocumentFragment();
        function add(field, value, label, detail) {
            const row = document.createElement('button');
            row.value = value;
            row.dataset.field = field;
            row.dataset.search = normalize(label + ' ' + detail);
            const name = document.createElement('span');
            name.textContent = label;
            const meta = document.createElement('small');
            meta.textContent = detail;
            name.append(meta);
            row.append(name, $('downloadCheck').content.cloneNode(true));
            row.setAttribute('aria-pressed', String(selected?.field === field && selected.value === value));
            row.onclick = () => {
                selected = { field, value };
                options.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
                row.setAttribute('aria-pressed', 'true');
                showSelection();
                setOpen(false);
                choose.focus({ preventScroll: true });
            };
            rows.append(row);
        }
        const categories = new Set(catalog.map(b => b.category));
        for (const category of categories) {
            if (category && categories.size > 1) add('category', category, category, 'كل كتب القسم');
        }
        for (const book of catalog) {
            const label = outdated(book) ? ' — يوجد تحديث' : missing(book) ? ' — ناقص' : done(book) ? ' — تم التحميل' : '';
            add('id', book.id, book.title + label, book.category);
        }
        options.replaceChildren(rows);
    }
    function refreshPicker() {
        options.replaceChildren();
        if (!picker.hidden) {
            listBooks();
            filterOptions();
        }
        showSelection();
    }
    search.oninput = filterOptions;
    choose.onclick = () => setOpen(picker.hidden);
    picker.onkeydown = event => {
        if (event.key === 'Escape') {
            setOpen(false);
            choose.focus();
        }
    };

    function render() {
        const pending = state.queue.length > 0;
        const files = volumes(catalog).filter(f => present.has(f.path));
        $('downloadUsage').textContent = 'اكتمل تحميل ' + catalog.filter(done).length + ' من العناوين. المساحة المستخدمة للكتب نحو '
            + mb(size(files)) + (legacy ? '، عدا المحفوظات القديمة.' : '.');
        $('newDownloads').hidden = !enabled || !catalog.length || !!active || pending;
        $('restoreDownloads').hidden = !validBatch(catalog.filter(missing));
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
        ({ state, present } = await OfflineStore.snapshot(catalog));
        const previous = new Set(saved(SHELF) || []);
        let changed = false;
        if (state.queue.length && !validQueue()) {
            state.queue = [];
            state.total = 0;
            changed = true;
            status('اختر قسمًا أو كتابًا لمتابعة التحميل.');
        }
        for (const b of catalog) {
            const record = state.books[b.id];
            if (!record && b.files.some(f => previous.has(f.id))) {
                // A surviving shelf hint alone cannot prove that all files are intact.
                state.books[b.id] = { status: 'missing', version: b.version };
                changed = true;
            } else if (record?.status === 'complete' && !done(b)) {
                record.status = 'missing';
                changed = true;
            }
        }
        if (changed) await database(state);
        OfflineStore.syncShelf(catalog, state, present);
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
        enabled = OfflineStore.enabled(config);
        legacy = !!saved('jal5is_offline_book_ids_v1')?.length;
        started = saved(SHELF) !== null;
        try {
            started ||= await caches.has(BOOKS) || (await indexedDB.databases?.())?.some(db => db.name === DB);
            if (!enabled && !started && !legacy) return;
            $('downloads').hidden = false;
            if (!navigator.serviceWorker || !window.indexedDB) throw Error();
            catalog = (await OfflineStore.catalog()).sort((a, b) => a.title.localeCompare(b.title, 'ar'));
            const files = volumes(catalog);
            $('downloadSummary').textContent = files.length + ' كتابًا وجزءًا ضمن ' + catalog.length
                + ' عنوانًا. حجم التحميل قبل الضغط ' + mb(files.reduce((n, f) => n + f.size, 0))
                + '، وعلى الجهاز نحو ' + mb(size(files)) + '. قد يزيل النظام الملفات عند الحاجة إلى مساحة.';
            if (started && !active) await exclusive(reconcile);
            refreshPicker();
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

    async function run(books, repair) {
        active = new AbortController();
        const { signal } = active;
        screenOn();
        try {
            if (!started) {
                try { navigator.storage.persist().catch(() => {}); } catch { /* Best effort. */ }
            }
            // Another settings tab may have finished or deleted books since the picker opened.
            ({ state, present } = await OfflineStore.snapshot(catalog));
            if (!books && !validQueue()) {
                state.queue = [];
                status('اختر قسمًا أو كتابًا لمتابعة التحميل.');
                return;
            }
            started = true;
            if (books) {
                books = books.filter(b => !done(b) || outdated(b));
                if (!books.length) {
                    status('جميع الكتب المختارة محمّلة بالفعل.');
                    return;
                }
                state.repair = repair;
                state.queue = books.map(b => b.id);
                state.total = volumes(books).length;
            }
            render();
            status('جارٍ تجهيز المكتبة. أبقِ هذه الصفحة مفتوحة أثناء التحميل.');
            await database(state);
            const cache = await OfflineStore.prepare(signal);
            // One streamed volume at a time limits memory pressure in Android WebView.
            while (state.queue.length) {
                if (signal.aborted) throw signal.reason;
                const book = catalog.find(b => b.id === state.queue[0]);
                if (!book) {
                    state.queue.shift();
                    await database(state);
                    continue;
                }
                status('جارٍ تحميل «' + book.title + '». أبقِ هذه الصفحة مفتوحة أثناء التحميل.');
                await OfflineStore.save(book, catalog, state, present, cache, signal, render);
                render();
            }
            status('اكتمل التحميل. افتح «المحفوظة بدون نت» في الرواق للقراءة.');
        } catch (error) {
            explain(signal.aborted ? new DOMException('Paused', 'AbortError') : error);
        } finally {
            active = null;
            wake?.release().catch(() => {});
            wake = null;
            refreshPicker();
            render();
        }
    }

    function exclusive(task) {
        return OfflineStore.exclusive(task, () => status('تُدار التحميلات في صفحة أخرى.'));
    }
    function start(books, repair = false) {
        if (active || (books ? !enabled || !validBatch(books) : !validQueue())) return;
        exclusive(() => run(books, repair));
    }
    $('restoreDownloads').onclick = () => start(catalog.filter(missing), true);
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
                if (name === BOOKS || name === LEGACY) await caches.delete(name);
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
            refreshPicker();
            render();
        } catch { status('تعذّر الحذف. أغلق صفحات المكتبة الأخرى ثم أعد المحاولة.'); }
    });
    $('webVersion').onclick = () => {
        if (++taps !== 7) return;
        try { localStorage.setItem(OfflineStore.UNLOCK, 'true'); } catch { return; }
        init().then(() => $('downloads').scrollIntoView());
    };
    init();
})();
